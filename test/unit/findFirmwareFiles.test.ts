import {afterEach, expect, test} from "bun:test";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import {findFirmwareFiles} from "../../src/renderer/plugins/managers/managerUtils";

const dirs: string[] = [];
const makeTree = (files: string[]) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "layoutkit-fw-"));
    dirs.push(root);
    for (const file of files) {
        fs.mkdirSync(path.join(root, path.dirname(file)), {recursive: true});
        fs.writeFileSync(path.join(root, file), file);
    }
    return root;
};
afterEach(() => dirs.splice(0).forEach((d) => fs.rmSync(d, {recursive: true, force: true})));

test("flat legacy folder", () => {
    const root = makeTree(["ver.cfg", "ResidentMenu.szs", "Entrance.szs", "Psl.szs", "notes.txt"]);
    expect(findFirmwareFiles(root)).toEqual({
        "Entrance.szs": path.join(root, "Entrance.szs"),
        "Psl.szs": path.join(root, "Psl.szs"),
        "ResidentMenu.szs": path.join(root, "ResidentMenu.szs"),
    });
});

test("NXThemes Installer systemData/extracted layout", () => {
    const root = makeTree([
        "ver.cfg",
        "qlaunch/lyt/ResidentMenu.szs",
        "qlaunch/lyt/Entrance.szs",
        "qlaunch/lyt/Flaunch.szs",
        "qlaunch/lyt/Set.szs",
        "qlaunch/lyt/Notification.szs",
        "qlaunch/lyt/common.szs",
        "playerselect/lyt/Psl.szs",
        "mypage/lyt/MyPage.szs",
    ]);
    const found = findFirmwareFiles(root);
    expect(Object.keys(found).sort()).toEqual([
        "Entrance.szs", "Flaunch.szs", "MyPage.szs", "Notification.szs", "Psl.szs", "ResidentMenu.szs", "Set.szs", "common.szs",
    ]);
    expect(found["Psl.szs"]).toBe(path.join(root, "playerselect/lyt/Psl.szs"));
    expect(found["MyPage.szs"]).toBe(path.join(root, "mypage/lyt/MyPage.szs"));
});

test("whole systemData folder with extracted/ nested one level deeper", () => {
    const root = makeTree(["extracted/ver.cfg", "extracted/qlaunch/lyt/ResidentMenu.szs", "nca/0100000000001000.nca"]);
    expect(findFirmwareFiles(root)).toEqual({
        "ResidentMenu.szs": path.join(root, "extracted/qlaunch/lyt/ResidentMenu.szs"),
    });
});

test("duplicate names: the shallowest file wins", () => {
    const root = makeTree(["ResidentMenu.szs", "qlaunch/lyt/ResidentMenu.szs"]);
    expect(findFirmwareFiles(root)["ResidentMenu.szs"]).toBe(path.join(root, "ResidentMenu.szs"));
});

test("ignores non-szs, unknown szs and directories named like targets", () => {
    const root = makeTree(["ResidentMenu.json", "Unknown.szs", "ResidentMenu/lyt/x.bflyt", "Entrance.szs/readme.txt"]);
    expect(findFirmwareFiles(root)).toEqual({});
});

test("empty folder and missing folder", () => {
    expect(findFirmwareFiles(makeTree([]))).toEqual({});
    expect(() => findFirmwareFiles(path.join(os.tmpdir(), "layoutkit-does-not-exist"))).toThrow();
});
