import * as fs from "fs";
import * as path from "path";
import * as mkdirp from "mkdirp";
import temp from "temp";
import {ncp} from "ncp";
import {shell} from "electron";
import {findFirmwareFiles, FIRMWARES_DIR, getDirectories, VERSION_CFG} from "./managerUtils";
import log from "electron-log";

const firmwareLog = log.scope("firmwareManager");

temp.track();

export default (context: any, inject: any) => {
    const $firmwareManager = {
        refresh() {
            return new Promise((resolve) => {
                context.store.commit("FIRMWARES_LOADING", true);
                setTimeout(() => {
                    context.$ipcService.fs.getUserDataPath().then((userDataPath) => {
                        const firmwaresPath = path.join(userDataPath, FIRMWARES_DIR);
                        mkdirp(firmwaresPath).then(() => {
                            const firmwares = getDirectories(firmwaresPath).sort(
                                (a, b) =>
                                    b.localeCompare(a, "en", {"sensitivity": "base"}),
                            );
                            context.store.commit("FIRMWARES_LOADING", false);
                            context.store.commit("FIRMWARES", firmwares);
                            resolve(null);
                        });
                    });
                }, 100);
            });
        },
        firmwareFiles(version) {
            return new Promise((resolve) => {
                context.$ipcService.fs.getUserDataPath().then((userDataPath) => {
                    const firmwarePath = path.join(userDataPath, FIRMWARES_DIR, version);
                    resolve(Object.keys(findFirmwareFiles(firmwarePath)));
                });
            });
        },
        import(directory) {
            return new Promise((resolve) => {
                context.$ipcService.fs.getUserDataPath().then((userDataPath) => {
                    fs.readFile(path.join(directory, VERSION_CFG), "utf8", (err, contents) => {
                        if (err) return firmwareLog.error("[firmwareManager]", err);
                        const versionString = contents.trim();

                        const newDirectory = path.join(userDataPath, FIRMWARES_DIR, versionString);
                        ncp(directory, newDirectory, () => {
                            try {
                                this.refresh();
                                resolve(null);
                            } catch (e) {
                                context.$popup.error(e);
                                resolve(null);
                            }
                        });
                    });
                });
            });
        },
        openInExplorer(version: string) {
            context.$ipcService.fs.getUserDataPath().then((userDataPath) => {
                shell.openPath(path.join(userDataPath, FIRMWARES_DIR, version)).then();
            });
        },
        delete(version: string) {
            return new Promise((resolve, reject) => {
                const usedIn = context.store.state.projects
                    .filter((p) => p.firmware === version)
                    .map((p) => p.name);
                if (usedIn.length > 0) {
                    // Firmware in use
                    reject(`This firmware is still in use by ${usedIn.join(", ")}. You have to remove those first, before you may delete firmware ${version}.`);
                } else {
                    context.$ipcService.fs.getUserDataPath().then(async (userDataPath) => {
                        await context.$ipcService.fs.trash([path.join(userDataPath, FIRMWARES_DIR, version)]);
                        resolve(null);
                        await this.refresh();
                    });
                }
            });
        },
        async openFirmwareFolderInToolbox(version) {
            const userDataPath = await context.$ipcService.fs.getUserDataPath();
            const firmwarePath = path.join(userDataPath, FIRMWARES_DIR, version);
            const dirPath = temp.mkdirSync("layoutkit");
            for (const [fileName, filePath] of Object.entries(findFirmwareFiles(firmwarePath))) {
                fs.copyFileSync(filePath, path.join(dirPath, `${version}-${fileName}`));
            }
            return context.$toolManager.editor.openFolder(dirPath);
        },
    };

    inject("firmwareManager", $firmwareManager);
    context.$firmwareManager = $firmwareManager;
}
