Set objShell = WScript.CreateObject("WScript.Shell")
strPath = Wscript.ScriptFullName
Set objFSO = CreateObject("Scripting.FileSystemObject")
Set objFile = objFSO.GetFile(strPath)
strFolder = objFSO.GetParentFolderName(objFile)

objShell.CurrentDirectory = strFolder
' Run dashboard and open browser
objShell.Run ".\venv\Scripts\python.exe dashboard.py", 0, False
WScript.Sleep 2000
objShell.Run "http://127.0.0.1:5000", 1, False
