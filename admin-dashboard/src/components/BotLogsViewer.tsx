'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Download, Trash2 } from 'lucide-react';

interface LogEntry {
  type: 'log' | 'connected' | 'disconnected';
  message: string;
  timestamp?: string;
}

interface BotLogsViewerProps {
  className?: string;
}

export default function BotLogsViewer({ className = '' }: BotLogsViewerProps) {
  const [logs, setLogs] = useState<string[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logCount, setLogCount] = useState(0);
  const logsEndRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  const scrollToBottom = () => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [logs]);

  const fetchLogs = async (lines: number = 50) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/bot-logs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
        body: JSON.stringify({ action: 'get', lines }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch logs');
      }

      const data = await response.json();
      if (data.success) {
        setLogs(data.logs || []);
        setLogCount(data.count || 0);
      } else {
        throw new Error(data.message || 'Failed to fetch logs');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch logs');
    } finally {
      setIsLoading(false);
    }
  };

  const startStreaming = () => {
    if (isStreaming) return;
    
    setIsStreaming(true);
    setError(null);
    
    // Create EventSource for Server-Sent Events
    // Note: EventSource doesn't support custom headers, so streaming may not work with auth
    const token = localStorage.getItem('token');
    const eventSource = new EventSource(`/api/bot-logs?action=stream&token=${encodeURIComponent(token || '')}`);
    eventSourceRef.current = eventSource;

    eventSource.onmessage = (event) => {
      try {
        const data: LogEntry = JSON.parse(event.data);
        
        if (data.type === 'log') {
          setLogs(prev => [...prev, data.message]);
        } else if (data.type === 'connected') {
          console.log('Log stream connected');
        } else if (data.type === 'disconnected') {
          console.log('Log stream disconnected');
          stopStreaming();
        }
      } catch (err) {
        console.error('Error parsing log event:', err);
      }
    };

    eventSource.onerror = (error) => {
      console.error('EventSource error:', error);
      setError('Log stream connection failed');
      stopStreaming();
    };
  };

  const stopStreaming = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    setIsStreaming(false);
  };

  const clearLogs = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/bot-logs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
        body: JSON.stringify({ action: 'clear' }),
      });

      if (response.ok) {
        setLogs([]);
        setLogCount(0);
      }
    } catch (err) {
      setError('Failed to clear logs');
    }
  };

  const downloadLogs = () => {
    const logText = logs.join('\n');
    const blob = new Blob([logText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bot-logs-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    // Load initial logs
    fetchLogs(50);

    // Cleanup on unmount
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  return (
    <div className={`bg-white rounded-lg shadow-md ${className}`}>
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Bot Logs</h3>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-500">
              {logCount} lines loaded
            </span>
            <button
              onClick={() => fetchLogs(50)}
              disabled={isLoading}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
              title="Refresh logs"
            >
              <RotateCcw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={isStreaming ? stopStreaming : startStreaming}
              className={`p-2 rounded-md transition-colors ${
                isStreaming 
                  ? 'text-red-600 hover:text-red-700 hover:bg-red-50' 
                  : 'text-green-600 hover:text-green-700 hover:bg-green-50'
              }`}
              title={isStreaming ? 'Stop streaming' : 'Start streaming'}
            >
              {isStreaming ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              onClick={downloadLogs}
              disabled={logs.length === 0}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors disabled:opacity-50"
              title="Download logs"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={clearLogs}
              className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
              title="Clear logs"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="p-4">
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        <div className="bg-gray-900 text-green-400 font-mono text-sm rounded-md p-4 h-96 overflow-y-auto">
          {logs.length === 0 && !isLoading ? (
            <div className="text-gray-500 text-center py-8">
              No logs available
            </div>
          ) : (
            <div className="space-y-1">
              {logs.map((log, index) => (
                <div key={index} className="whitespace-pre-wrap break-words">
                  {log}
                </div>
              ))}
              <div ref={logsEndRef} />
            </div>
          )}
        </div>

        {isLoading && (
          <div className="mt-4 text-center">
            <div className="inline-flex items-center px-4 py-2 text-sm text-gray-600">
              <RotateCcw className="w-4 h-4 mr-2 animate-spin" />
              Loading logs...
            </div>
          </div>
        )}

        {isStreaming && (
          <div className="mt-4 text-center">
            <div className="inline-flex items-center px-4 py-2 text-sm text-green-600 bg-green-50 rounded-md">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
              Live streaming logs...
            </div>
          </div>
        )}
      </div>
    </div>
  );
} 