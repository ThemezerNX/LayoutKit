import * as fs from "fs";
import * as path from "path";
import {isTarget, toTitleId} from "@themezernx/target-parser/dist";

const PROJECTS_DIR = "projects";
const FIRMWARES_DIR = "firmwares";
const VERSION_CFG = "ver.cfg";
const TOOLS_DIR = "tools";

const SARCTOOL_DIR = "sarctool";
const SARCTOOL_EXE = "sarc_tool.exe";
const THEMEINJECTOR_DIR = "themeinjector";
const THEMEINJECTOR_EXE = "SwitchThemes.exe";
const TOOLBOX_DIR = "toolbox";
const TOOLBOX_EXE = "Toolbox.exe";
const LAYOUTEDITOR_DIR = "layouteditor";
const LAYOUTEDITOR_EXE = "Switch Layout Editor.exe";

const getDirectories = source =>
    fs.readdirSync(source, {withFileTypes: true})
        .filter(d => d.isDirectory())
        .map(d => d.name);

const getFiles = source =>
    fs.readdirSync(source, {withFileTypes: true})
        .map(d => d.name);

// Maps each target .szs filename to its full path. Firmware folders are either flat (all .szs files at the top)
// or an NXThemes Installer dump (qlaunch/lyt/*.szs, playerselect/lyt/Psl.szs, mypage/lyt/MyPage.szs).
// Breadth-first, so on a duplicate name the shallowest file wins (a flat .szs beats a nested one).
const findFirmwareFiles = (source: string): Record<string, string> => {
    const found: Record<string, string> = {};
    let queue = [source];
    while (queue.length > 0) {
        const next: string[] = [];
        for (const dir of queue) {
            const entries = fs.readdirSync(dir, {withFileTypes: true})
                .sort((a, b) => a.name.localeCompare(b.name));
            for (const d of entries) {
                const fullPath = path.join(dir, d.name);
                if (d.isDirectory()) next.push(fullPath);
                else if (d.isFile() && path.extname(d.name).toLowerCase() === ".szs" && isTarget(d.name) && !found[d.name]) {
                    found[d.name] = fullPath;
                }
            }
        }
        queue = next;
    }
    return found;
};

const getFtpDestination = source => {
    const filename = path.basename(source);
    const titleId = toTitleId(filename);
    return `/atmosphere/contents/${titleId}/romfs/lyt/${filename}`;
};

export {
    PROJECTS_DIR,
    FIRMWARES_DIR,
    TOOLS_DIR,
    VERSION_CFG,
    SARCTOOL_DIR,
    SARCTOOL_EXE,
    THEMEINJECTOR_EXE,
    THEMEINJECTOR_DIR,
    TOOLBOX_DIR,
    TOOLBOX_EXE,
    LAYOUTEDITOR_DIR,
    LAYOUTEDITOR_EXE,
    getDirectories,
    getFiles,
    findFirmwareFiles,
    getFtpDestination,
};