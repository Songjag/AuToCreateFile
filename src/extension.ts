import * as vscode from "vscode";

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
  const found = await vscode.workspace.findFiles("**/*.learner", "**/node_modules/**", 1);
  return found.length > 0;
}

async function handleCreatedUri(uri: vscode.Uri): Promise<void> {
  const stat = await tryStat(uri);

  if (!stat || stat.type !== vscode.FileType.Directory) {
    return;
  }

  if (!(await workspaceHasLearnerFile())) {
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
}

async function ensureFile(uri: vscode.Uri, content: string, overwrite: boolean): Promise<void> {
  const exists = await tryStat(uri);
  const bytes = new TextEncoder().encode(content);

  if (exists && !overwrite) {
    return;
  }

  if (exists && overwrite) {
    await vscode.workspace.fs.writeFile(uri, bytes);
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

function defaultSourceContent(folderName: string, language: SupportedLanguage): string {
  const functionName = sanitizeFunctionName(folderName, language);

  if (language === "python") {
    return `def ${functionName}():\n    pass\n\n\nif __name__ == \"__main__\":\n    ${functionName}()\n`;
  }

  if (language === "cpp") {
    return `#include <bits/stdc++.h>\nusing namespace std;\n\nvoid ${functionName}() {\n}\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n\n    ${functionName}();\n    return 0;\n}\n`;
  }

  if (language === "c") {
    return `#include <stdio.h>\n\nstatic void ${functionName}(void) {\n}\n\nint main(void) {\n    ${functionName}();\n    return 0;\n}\n`;
  }

  if (language === "java") {
    const className = sanitizeJavaClassName(folderName);
    return `public class ${className} {\n    public static void main(String[] args) {\n    }\n}\n`;
  }

  if (language === "javascript") {
    return `function ${functionName}() {\n}\n\n${functionName}();\n`;
  }

  if (language === "go") {
    return `package main\n\nfunc ${functionName}() {\n}\n\nfunc main() {\n    ${functionName}()\n}\n`;
  }

  return `fn ${functionName}() {\n}\n\nfn main() {\n    ${functionName}();\n}\n`;
}

function defaultMarkdownContent(folderName: string): string {
  return `# ${folderName}\n\n- Đề bài:\n- Ý tưởng:\n- Độ phức tạp:\n`;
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
  }
}

function sanitizeJavaClassName(folderName: string): string {
  const cleaned = folderName.replace(/[^a-zA-Z0-9_]/g, " ").trim();
  const pascal = cleaned
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

  if (!pascal) {
    return "Main";
  }

  if (/^[0-9]/.test(pascal)) {
    return `Problem${pascal}`;
  }

  return pascal;
}

function sanitizeFunctionName(name: string, language: SupportedLanguage): string {
  const words = name
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.toLowerCase());

  let candidate: string;

  if (words.length === 0) {
    candidate = "run";
  } else if (language === "javascript" || language === "go") {
    candidate = words[0] + words.slice(1).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join("");
  } else {
    candidate = words.join("_");
  }

  if (/^[0-9]/.test(candidate)) {
    candidate = `task_${candidate}`;
  }

  if (candidate === "main") {
    candidate = "run_main";
  }

  return candidate;
}

function getFolderName(uri: vscode.Uri): string {
  const normalized = uri.path.replace(/\/$/, "");
  const parts = normalized.split("/").filter(Boolean);
  return parts[parts.length - 1] ?? "NewFolder";
}

export function deactivate(): void {
  // No cleanup needed.
}
