import Foundation
import CoreServices
import UniformTypeIdentifiers

struct AssocEntry: Codable {
    let ext: String
    let uti: String
    let currentHandler: String
    let isDefault: Bool
}

let supportedExts = ["mp3", "flac", "wav", "m4a", "aac", "ogg", "opus", "aiff", "wma", "ape", "wv", "dsf", "webm"]

func getStatus(bundleId: String) -> [AssocEntry] {
    var list: [AssocEntry] = []
    for ext in supportedExts {
        let uti = UTType(filenameExtension: ext)?.identifier ?? "public.\(ext)"
        let handler = LSCopyDefaultRoleHandlerForContentType(uti as CFString, .all)?.takeRetainedValue() as String? ?? ""
        list.append(AssocEntry(
            ext: ext,
            uti: uti,
            currentHandler: handler,
            isDefault: handler.lowercased() == bundleId.lowercased()
        ))
    }
    return list
}

func printJson(_ entries: [AssocEntry]) {
    let encoder = JSONEncoder()
    if let data = try? encoder.encode(entries), let str = String(data: data, encoding: .utf8) {
        print(str)
    } else {
        print("[]")
    }
}

let args = CommandLine.arguments
guard args.count >= 3 else {
    fputs("Usage: mtape-assoc <status|set> <bundleId> [appPath] [exts...]\n", stderr)
    exit(1)
}

let cmd = args[1]
let bundleId = args[2]

if cmd == "status" {
    printJson(getStatus(bundleId: bundleId))
    exit(0)
}

if cmd == "set" {
    guard args.count >= 5 else {
        fputs("Usage: mtape-assoc set <bundleId> <appPath> <ext...>\n", stderr)
        exit(1)
    }
    let appPath = args[3]
    if !appPath.isEmpty && FileManager.default.fileExists(atPath: appPath) {
        let appURL = URL(fileURLWithPath: appPath) as CFURL
        LSRegisterURL(appURL, true)
    }
    let exts = Array(args[4...])
    for rawExt in exts {
        let ext = rawExt.lowercased().trimmingCharacters(in: CharacterSet(charactersIn: "."))
        if let uti = UTType(filenameExtension: ext)?.identifier {
            LSSetDefaultRoleHandlerForContentType(uti as CFString, .all, bundleId as CFString)
        }
    }
    printJson(getStatus(bundleId: bundleId))
    exit(0)
}

fputs("Unknown command: \(cmd)\n", stderr)
exit(1)
