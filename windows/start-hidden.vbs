Option Explicit

Dim fso, shell, root, serverScript, command
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

root = fso.GetParentFolderName(WScript.ScriptFullName)
serverScript = fso.BuildPath(root, "serve.ps1")
shell.CurrentDirectory = fso.GetParentFolderName(root)

command = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File " & Chr(34) & serverScript & Chr(34)
If WScript.Arguments.Named.Exists("no-browser") Then
  command = command & " -NoBrowser"
End If
shell.Run command, 0, False
