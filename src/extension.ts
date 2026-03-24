import * as vscode from "vscode";
import * as os from "os";

type SupportedLanguage =
  | "python"
  | "cpp"
  | "c"
  | "java"
  | "javascript"
  | "go"
  | "rust";

export function activate(context: vscode.ExtensionContext): void {
  const watcher = vscode.workspace.onDidCreateFiles(async (event: vscode.FileCreateEvent) => {
    for (const uri of event.files) {
      await handleCreatedUri(uri);
    }
  });

  context.subscriptions.push(watcher);
}

async function workspaceHasLearnerFile(): Promise<boolean> {
  const learner = await vscode.workspace.findFiles("**/*.learner", "**/node_modules/**", 1);
  const leaner = await vscode.workspace.findFiles("**/*.leaner", "**/node_modules/**", 1);
  return learner.length > 0 || leaner.length > 0;
}

async function handleCreatedUri(uri: vscode.Uri): Promise<void> {
  const stat = await tryStat(uri);

  if (!stat) {
    return;
  }

  const hasLearner = await workspaceHasLearnerFile();

  if (stat.type === vscode.FileType.Directory) {
    if (!hasLearner) {
      return;
    }

    const folderName = getFolderName(uri);
    const config = vscode.workspace.getConfiguration("autoCreateFile");

    const language = normalizeLanguage(config.get<string>("language"));
    const sourceExt = extensionForLanguage(language);

    const createMarkdown = config.get<boolean>("createMarkdown", true);
    const overwriteExisting = config.get<boolean>("overwriteExisting", false);

    const sourceFileUri = vscode.Uri.joinPath(uri, `${folderName}.${sourceExt}`);
    await ensureFile(sourceFileUri, defaultSourceContent(folderName, language), overwriteExisting);

    if (createMarkdown) {
      const markdownUri = vscode.Uri.joinPath(uri, `${folderName}.md`);
      await ensureFile(markdownUri, defaultMarkdownContent(folderName), overwriteExisting);
    }
  } else if (stat.type === vscode.FileType.File) {
    if (!hasLearner) {
        try {
            const fileData = await vscode.workspace.fs.readFile(uri);
            if (fileData.length === 0) {
                const ext = uri.path.split('.').pop()?.toLowerCase();
                const machineName = os.hostname();
                const time = new Date().toLocaleString("vi-VN");
                let content = `///\n/// create by: ${machineName}\n/// time create: ${time}\n///\n\n`;
                if (ext === "cpp" || ext === "cc" || ext === "cxx") {
                    content += "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    return 0;\n}\n";
                } else if (ext === "c") {
                    content += "#include <stdio.h>\n\nint main() {\n    return 0;\n}\n";
                }
                await vscode.workspace.fs.writeFile(uri, new TextEncoder().encode(content));
            }
        } catch { }
    }
  }
}

async function ensureFile(uri: vscode.Uri, content: string, overwrite: boolean): Promise<void> {
  const exists = await tryStat(uri);
  const bytes = new TextEncoder().encode(content);

  if (exists && !overwrite) {
    return;
  }

  await vscode.workspace.fs.writeFile(uri, bytes);
}

async function tryStat(uri: vscode.Uri): Promise<vscode.FileStat | undefined> {
  try {
    return await vscode.workspace.fs.stat(uri);
  } catch {
    return undefined;
  }
}

function getFolderName(uri: vscode.Uri): string {
  const parts = uri.path.split("/");
  return parts[parts.length - 1];
}

function sanitizeFunctionName(name: string, language: SupportedLanguage): string {
  const clean = name.replace(/[^a-zA-Z0-9_]/g, "_");
  if (/^[0-9]/.test(clean)) {
    return `f_${clean}`;
  }
  return clean;
}

function sanitizeJavaClassName(name: string): string {
  const clean = name.replace(/[^a-zA-Z0-9_]/g, "_");
  if (/^[0-9]/.test(clean)) {
    return `C_${clean}`;
  }
  return clean;
}

function defaultSourceContent(folderName: string, language: SupportedLanguage): string {
  const functionName = sanitizeFunctionName(folderName, language);
  const machineName = os.hostname();
  const time = new Date().toLocaleString("vi-VN");
  const commentPrefix = language === "python" ? "#" : "//";
  const header = `${commentPrefix} Create by: ${machineName}\n${commentPrefix} time create: ${time}\n\n`;

  if (language === "python") {
    return header + `def ${functionName}():\n    pass\n\n\nif __name__ == "__main__":\n    ${functionName}()\n`;
  }

  if (language === "cpp") {
    return header + `#include <bits/stdc++.h>\nusing namespace std;\n\nvoid ${functionName}() {\n}\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n\n    ${functionName}();\n    return 0;\n}\n`;
  }

  if (language === "c") {
    return header + `#include <stdio.h>\n\nstatic void ${functionName}(void) {\n}\n\nint main(void) {\n    ${functionName}();\n    return 0;\n}\n`;
  }

  if (language === "java") {
    const className = sanitizeJavaClassName(folderName);
    return header + `public class ${className} {\n    public static void main(String[] args) {\n    }\n}\n`;
  }

  if (language === "javascript") {
    return header + `function ${functionName}() {\n}\n\n${functionName}();\n`;
  }

  if (language === "go") {
    return header + `package main\n\nfunc ${functionName}() {\n}\n\nfunc main() {\n    ${functionName}()\n}\n`;
  }

  return header + `fn ${functionName}() {\n}\n\nfn main() {\n    ${functionName}();\n}\n`;
}

function defaultMarkdownContent(folderName: string): string {
  const machineName = os.hostname();
  const time = new Date().toLocaleString("vi-VN");
  const header = `<!--\nCreate by: ${machineName}\ntime create: ${time}\n-->\n\n`;
  return header + `# ${folderName}\n\n- Đề bài:\n- Ý tưởng:\n- Độ phức tạp:\n`;
}

function normalizeLanguage(value: string | undefined): SupportedLanguage {
  switch (value) {
    case "python":
    case "cpp":
    case "c":
    case "java":
    case "javascript":
    case "go":
    case "rust":
      return value;
    default:
      return "python";
  }
}

function extensionForLanguage(language: SupportedLanguage): string {
  switch (language) {
    case "python":
      return "py";
    case "cpp":
      return "cpp";
    case "c":
      return "c";
    case "java":
      return "java";
    case "javascript":
      return "js";
    case "go":
      return "go";
    case "rust":
      return "rs";
    default:
      return "py";
  }
}
