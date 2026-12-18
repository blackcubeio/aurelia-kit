import { type ChildProcess, spawn } from 'node:child_process';
import { createServer, type AddressInfo } from 'node:net';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
    export interface ProvidedContext {
        /** The origin of the PHP server of the tests (`http://localhost:<port>`). */
        server: string;
    }
}

/** A free port of the machine: `php -S` cannot take one itself. */
function freePort(): Promise<number> {
    return new Promise<number>((resolve, reject) => {
        const probe = createServer();

        probe.on('error', reject);
        probe.listen(0, 'localhost', () => {
            const port = (probe.address() as AddressInfo).port;

            probe.close(() => {
                resolve(port);
            });
        });
    });
}

/** The origin once it answers: `php -S` says nothing on its standard output when it listens. */
function answering(origin: string, attempts: number): Promise<void> {
    return fetch(`${origin}/dialogs/edit`)
        .then(() => undefined)
        .catch((error: unknown) => {
            if (attempts <= 0) {
                throw error;
            }
            return new Promise<void>((resolve) => {
                setTimeout(resolve, 100);
            }).then(() => answering(origin, attempts - 1));
        });
}

/**
 * The PHP server of the tests (`test/server-php`), under the built-in server of PHP: what the kit asks a server —
 * the HTML of a dialog, the answer to its forms, the fragments of ajaxify. Started before the tests, its origin
 * provided to them (`inject('server')`), stopped after them.
 */
export default function setup(project: TestProject): Promise<() => void> {
    const processes: ChildProcess[] = [];

    return freePort()
        .then((port) => {
            const origin = `http://localhost:${port}`;
            const server = spawn('php', ['-S', `localhost:${port}`, 'test/server-php/router.php'], { stdio: 'ignore' });
            processes.push(server);

            return answering(origin, 50).then(() => origin);
        })
        .then((origin) => {
            project.provide('server', origin);

            return () => {
                for (const server of processes) {
                    server.kill();
                }
            };
        });
}
