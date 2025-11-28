import { spawn } from 'node:child_process';

export default class ServiceRunner {
  constructor(private readonly service: string) {}

  private onError(error: Error): void {
    console.error(error);
  }

  private onClose(
    resolve: (value: void | PromiseLike<void>) => void,
    reject: (reason?: Error) => void,
  ): (code: number) => void {
    return (code: number) => {
      if (code === 0) {
        console.log(`Process ${this.service} exited with code ${code}`);
        resolve();
      } else {
        reject(new Error(`Process ${this.service} exited with code ${code}`));
      }
    };
  }

  async run(): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const childProcess = spawn(process.platform.startsWith('win') ? 'npm.cmd' : 'npm', ['run', this.service], {
        stdio: 'inherit',
        shell: process.platform.startsWith('win'),
      });

      childProcess.on('error', this.onError);

      childProcess.on('close', this.onClose(resolve, reject));
    });
  }
}
