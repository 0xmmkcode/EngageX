import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import Logger from './logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class ProcessManager {
  constructor() {
    this.botProcess = null;
    this.processState = {
      status: 'stopped', // stopped, starting, running, stopping, crashed
      pid: null,
      startTime: null,
      lastError: null,
      restartCount: 0,
      maxRestarts: 3
    };
    this.listeners = new Set();
  }

  // Add event listeners for process state changes
  on(event, callback) {
    this.listeners.add({ event, callback });
  }

  // Emit events to listeners
  emit(event, data) {
    this.listeners.forEach(listener => {
      if (listener.event === event) {
        try {
          listener.callback(data);
        } catch (error) {
          Logger.error('[PROCESS_MANAGER] Error in event listener:', error);
        }
      }
    });
  }

  // Start the bot process
  async startBot() {
    if (this.botProcess && !this.botProcess.killed) {
      Logger.warn('[PROCESS_MANAGER] Bot process is already running');
      return { success: false, message: 'Bot is already running' };
    }

    try {
      Logger.info('[PROCESS_MANAGER] Starting bot process...');
      this.processState.status = 'starting';
      this.processState.startTime = new Date();
      this.emit('stateChange', this.processState);

      // Spawn the bot process
      const botScriptPath = join(__dirname, '..', 'bot-process.js');
      this.botProcess = spawn('node', [botScriptPath], {
        stdio: ['pipe', 'pipe', 'pipe', 'ipc'],
        env: process.env,
        cwd: join(__dirname, '..')
      });

      this.processState.pid = this.botProcess.pid;
      Logger.info(`[PROCESS_MANAGER] Bot process started with PID: ${this.botProcess.pid}`);

      // Handle process messages
      this.botProcess.on('message', (message) => {
        Logger.info('[PROCESS_MANAGER] Message from bot process:', message);
        
        switch (message.type) {
          case 'ready':
            this.processState.status = 'running';
            this.processState.lastError = null;
            Logger.success('[PROCESS_MANAGER] Bot process is ready and running');
            this.emit('stateChange', this.processState);
            break;
          case 'error':
          case 'login_error':
          case 'mongodb_error':
            this.processState.lastError = message.error;
            Logger.error('[PROCESS_MANAGER] Bot process error:', message.error);
            this.emit('error', { error: message.error, type: message.type });
            break;
        }
      });

      // Handle stdout (log output)
      this.botProcess.stdout.on('data', (data) => {
        const output = data.toString().trim();
        if (output) {
          Logger.info(`[BOT_STDOUT] ${output}`);
          this.emit('log', { level: 'info', message: output });
        }
      });

      // Handle stderr (error output)
      this.botProcess.stderr.on('data', (data) => {
        const output = data.toString().trim();
        if (output) {
          Logger.error(`[BOT_STDERR] ${output}`);
          this.emit('log', { level: 'error', message: output });
        }
      });

      // Handle process exit
      this.botProcess.on('exit', (code, signal) => {
        Logger.warn(`[PROCESS_MANAGER] Bot process exited with code ${code}, signal ${signal}`);
        
        if (code === 0) {
          this.processState.status = 'stopped';
        } else {
          this.processState.status = 'crashed';
          this.processState.lastError = `Process exited with code ${code}`;
          this.processState.restartCount++;
        }

        this.processState.pid = null;
        this.botProcess = null;
        this.emit('stateChange', this.processState);

        // Auto-restart if crashed and under restart limit
        if (code !== 0 && this.processState.restartCount < this.processState.maxRestarts) {
          Logger.info(`[PROCESS_MANAGER] Auto-restarting bot process (attempt ${this.processState.restartCount}/${this.processState.maxRestarts})`);
          setTimeout(() => {
            this.startBot();
          }, 5000); // Wait 5 seconds before restart
        }
      });

      // Handle process errors
      this.botProcess.on('error', (error) => {
        Logger.error('[PROCESS_MANAGER] Failed to start bot process:', error);
        this.processState.status = 'crashed';
        this.processState.lastError = error.message;
        this.processState.pid = null;
        this.botProcess = null;
        this.emit('stateChange', this.processState);
      });

      return { success: true, message: 'Bot process started successfully', pid: this.botProcess.pid };

    } catch (error) {
      Logger.error('[PROCESS_MANAGER] Error starting bot process:', error);
      this.processState.status = 'crashed';
      this.processState.lastError = error.message;
      this.emit('stateChange', this.processState);
      return { success: false, message: error.message };
    }
  }

  // Stop the bot process
  async stopBot() {
    if (!this.botProcess || this.botProcess.killed) {
      Logger.warn('[PROCESS_MANAGER] No bot process to stop');
      return { success: false, message: 'No bot process running' };
    }

    try {
      Logger.info('[PROCESS_MANAGER] Stopping bot process...');
      this.processState.status = 'stopping';
      this.emit('stateChange', this.processState);

      // Send SIGTERM for graceful shutdown
      this.botProcess.kill('SIGTERM');

      // Wait for process to exit gracefully, then force kill if needed
      const timeout = setTimeout(() => {
        if (this.botProcess && !this.botProcess.killed) {
          Logger.warn('[PROCESS_MANAGER] Force killing bot process');
          this.botProcess.kill('SIGKILL');
        }
      }, 10000); // 10 second timeout

      return new Promise((resolve) => {
        this.botProcess.on('exit', () => {
          clearTimeout(timeout);
          this.processState.status = 'stopped';
          this.processState.pid = null;
          this.botProcess = null;
          this.emit('stateChange', this.processState);
          Logger.info('[PROCESS_MANAGER] Bot process stopped successfully');
          resolve({ success: true, message: 'Bot process stopped successfully' });
        });
      });

    } catch (error) {
      Logger.error('[PROCESS_MANAGER] Error stopping bot process:', error);
      return { success: false, message: error.message };
    }
  }

  // Restart the bot process
  async restartBot() {
    Logger.info('[PROCESS_MANAGER] Restarting bot process...');
    
    // Reset restart count on manual restart
    this.processState.restartCount = 0;
    
    if (this.botProcess && !this.botProcess.killed) {
      await this.stopBot();
    }
    
    // Wait a moment before starting
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    return await this.startBot();
  }

  // Pause the bot (stop without marking as crashed)
  async pauseBot() {
    if (!this.botProcess || this.botProcess.killed) {
      return { success: false, message: 'No bot process running' };
    }

    // For now, pause just stops the process
    // In a more advanced implementation, we could send a pause signal
    const result = await this.stopBot();
    if (result.success) {
      this.processState.status = 'paused';
      this.emit('stateChange', this.processState);
    }
    return result;
  }

  // Resume the bot (start from paused state)
  async resumeBot() {
    if (this.processState.status !== 'paused') {
      return { success: false, message: 'Bot is not in paused state' };
    }

    return await this.startBot();
  }

  // Get current process state
  getState() {
    return {
      ...this.processState,
      uptime: this.processState.startTime ? Date.now() - this.processState.startTime.getTime() : 0,
      isRunning: this.botProcess && !this.botProcess.killed,
      hasProcess: !!this.botProcess
    };
  }

  // Get formatted uptime
  getFormattedUptime() {
    if (!this.processState.startTime) return '0s';
    
    const uptime = Date.now() - this.processState.startTime.getTime();
    const seconds = Math.floor(uptime / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ${hours % 24}h ${minutes % 60}m`;
    if (hours > 0) return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  }

  // Clean shutdown
  async shutdown() {
    Logger.info('[PROCESS_MANAGER] Shutting down process manager...');
    if (this.botProcess && !this.botProcess.killed) {
      await this.stopBot();
    }
    this.listeners.clear();
  }
}

// Export singleton instance
const processManager = new ProcessManager();
export default processManager;