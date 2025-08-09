import chalk from 'chalk';

export default class Logger {
  static _timestamp() {
    const now = new Date();
    return chalk.gray(`[${now.toISOString().replace('T', ' ').split('.')[0]}]`);
  }

  static log(...args) {
    console.log(this._timestamp(), chalk.white('[LOG]'), ...args);
  }

  static info(...args) {
    console.info(this._timestamp(), chalk.cyan('[INFO]'), ...args);
  }

  static warn(...args) {
    console.warn(this._timestamp(), chalk.yellow('[WARN]'), ...args);
  }

  static error(...args) {
    console.error(this._timestamp(), chalk.red('[ERROR]'), ...args);
  }

  static success(...args) {
    console.log(this._timestamp(), chalk.green('[SUCCESS]'), ...args);
  }
}
