Unicode true
RequestExecutionLevel user
Name "ABI Merchant Helper Tiếng Việt"
OutFile "${OUTPUT_FILE}"
InstallDir "$LOCALAPPDATA\ABI Merchant Helper VI"
Icon "${PAYLOAD}\Merchant-Viet\ui\merchant-helper.ico"
UninstallIcon "${PAYLOAD}\Merchant-Viet\ui\merchant-helper.ico"
SetCompressor /SOLID lzma

VIProductVersion "3.3.0.3"
VIAddVersionKey "ProductName" "ABI Merchant Helper Tiếng Việt"
VIAddVersionKey "FileDescription" "Bộ cài ABI Merchant Helper Tiếng Việt"
VIAddVersionKey "FileVersion" "3.3.0-vi.3"
VIAddVersionKey "ProductVersion" "3.3.0-vi.3"
VIAddVersionKey "LegalCopyright" "GPL v3"

!include "LogicLib.nsh"
!include "WinVer.nsh"
!include "x64.nsh"
!define UNINSTALL_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\ABI Merchant Helper VI"

Page license
LicenseData "${PAYLOAD}\LICENSE"
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles
LoadLanguageFile "${NSISDIR}\Contrib\Language files\Vietnamese.nlf"

Function .onInit
  ${IfNot} ${IsNativeAMD64}
  ${OrIfNot} ${AtLeastBuild} 20348
    MessageBox MB_ICONSTOP "Cần Windows x64 build 20348 trở lên và Microsoft Edge WebView2 Runtime."
    Abort
  ${EndIf}
FunctionEnd

Section "Cài đặt"
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  File /r "${PAYLOAD}\*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  SetOutPath "$INSTDIR\Merchant-Viet"
  CreateShortcut "$SMPROGRAMS\ABI Merchant Helper VI.lnk" "$INSTDIR\Merchant-Viet\abi-merchant-helper.exe" "--port 8877"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayName" "ABI Merchant Helper Tiếng Việt"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayVersion" "3.3.0-vi.3"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayIcon" "$INSTDIR\Merchant-Viet\abi-merchant-helper.exe"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "UninstallString" '$\"$INSTDIR\Uninstall.exe$\"'
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  SetShellVarContext current
  SetOutPath "$TEMP"
  Delete "$SMPROGRAMS\ABI Merchant Helper VI.lnk"
  DeleteRegKey HKCU "${UNINSTALL_KEY}"
  !include "${REMOVE_PAYLOAD}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
