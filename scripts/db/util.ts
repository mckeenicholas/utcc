export const log = (message: string): void => {
	process.stdout.write(`${message}\n`);
};

export const logError = (message: string): void => {
	console.error(message);
};

export const readPassword = async (promptText: string): Promise<string> => {
	if (!process.stdin.isTTY) {
		const chunks: Buffer[] = [];
		for await (const chunk of process.stdin) {
			chunks.push(Buffer.from(chunk as Uint8Array));
		}
		return Buffer.concat(chunks).toString("utf8").split(/\r?\n/u)[0] ?? "";
	}

	process.stdout.write(promptText);
	process.stdin.setRawMode(true);
	process.stdin.resume();
	process.stdin.setEncoding("utf8");

	return new Promise((resolve, reject) => {
		let value = "";

		const cleanup = () => {
			process.stdin.setRawMode(false);
			process.stdin.pause();
			process.stdin.off("data", onData);
			process.stdin.off("end", onEnd);
		};

		const onData = (data: string) => {
			for (const char of data) {
				if (char === "\u0003") {
					cleanup();
					reject(new Error("Aborted"));
					return;
				}
				if (char === "\r" || char === "\n") {
					cleanup();
					process.stdout.write("\n");
					resolve(value);
					return;
				}
				if (char === "\u007F" || char === "\b") {
					value = value.slice(0, -1);
				} else {
					value += char;
				}
			}
		};

		const onEnd = () => {
			cleanup();
			resolve(value);
		};

		process.stdin.on("data", onData);
		process.stdin.on("end", onEnd);
	});
};
