Set objShell = WScript.CreateObject("WScript.Shell")
strPath = Wscript.ScriptFullName
Set objFSO = CreateObject("Scripting.FileSystemObject")
Set objFile = objFSO.GetFile(strPath)
strFolder = objFSO.GetParentFolderName(objFile)

objShell.CurrentDirectory = strFolder
' Use pythonw.exe to run without a console window
objShell.Run ".\venv\Scripts\pythonw.exe workflow.py", 0, False
