Unicode true
RequestExecutionLevel user
Name "ABI Merchant Helper Tiếng Việt"
OutFile "${OUTPUT_FILE}"
InstallDir "$LOCALAPPDATA\ABI Merchant Helper VI"
Icon "${PAYLOAD}\Merchant-Viet\ui\merchant-helper.ico"
UninstallIcon "${PAYLOAD}\Merchant-Viet\ui\merchant-helper.ico"
SetCompressor /SOLID lzma

VIProductVersion "${NUMERIC_VERSION}"
VIAddVersionKey "ProductName" "ABI Merchant Helper Tiếng Việt"
VIAddVersionKey "FileDescription" "Bộ cài ABI Merchant Helper Tiếng Việt"
VIAddVersionKey "FileVersion" "${APP_VERSION}"
VIAddVersionKey "ProductVersion" "${APP_VERSION}"
VIAddVersionKey "LegalCopyright" "GPL v3"

!include "LogicLib.nsh"
!include "WinVer.nsh"
!include "x64.nsh"
!include "FileFunc.nsh"
!define UNINSTALL_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\ABI Merchant Helper VI"

Var UpdatePid

Page license SkipUpdateLicense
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
  ${GetParameters} $R0
  ${GetOptions} $R0 "/UPDATE_FROM_PID=" $UpdatePid
  ${If} $UpdatePid != ""
    System::Call 'kernel32::OpenProcess(i 0x00100000, i 0, i $UpdatePid) p .r0'
    ${If} $0 != 0
      System::Call 'kernel32::WaitForSingleObject(p r0, i 15000) i .r1'
      System::Call 'kernel32::CloseHandle(p r0)'
      ${If} $1 != 0
        MessageBox MB_ICONSTOP "Hãy đóng Merchant Helper trước khi cập nhật."
        Abort
      ${EndIf}
    ${EndIf}
  ${EndIf}
FunctionEnd

Function SkipUpdateLicense
  ${If} $UpdatePid != ""
    Abort
  ${EndIf}
FunctionEnd

Function .onInstSuccess
  ${If} $UpdatePid != ""
    Exec '"$INSTDIR\Merchant-Viet\abi-merchant-helper.exe" --port 8877'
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
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayVersion" "${APP_VERSION}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayIcon" "$INSTDIR\Merchant-Viet\abi-merchant-helper.exe"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "UninstallString" '$\"$INSTDIR\Uninstall.exe$\"'
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoRepair" 1
  ${If} $UpdatePid != ""
    SetAutoClose true
  ${EndIf}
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
