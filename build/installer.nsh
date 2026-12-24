!ifndef BUILD_UNINSTALLER
!include "nsDialogs.nsh"

Var ShortcutDialog
Var CheckboxDesktop
Var CheckboxStartMenu
Var CreateDesktopShortcut
Var CreateStartMenuShortcut

!macro customInit
  StrCpy $CreateDesktopShortcut "1"
  StrCpy $CreateStartMenuShortcut "1"
!macroend

!macro customPageAfterChangeDir
  Page custom CapiviewShortcutsPageCreate CapiviewShortcutsPageLeave

  Function CapiviewShortcutsPageCreate
    ${if} ${isUpdated}
      Abort
    ${endif}

    !insertmacro MUI_HEADER_TEXT "Opções de Atalhos" "Escolha onde os atalhos do CapiView devem ser criados."

    nsDialogs::Create 1018
    Pop $ShortcutDialog
    ${If} $ShortcutDialog == error
      Abort
    ${EndIf}

    ${NSD_CreateLabel} 0 8u 100% 24u "Selecione os atalhos que você deseja criar após a instalação do CapiView:"
    Pop $0

    ${NSD_CreateCheckbox} 12u 38u 100% 14u "Criar atalho na Área de Trabalho"
    Pop $CheckboxDesktop
    ${If} $CreateDesktopShortcut == "1"
      ${NSD_Check} $CheckboxDesktop
    ${EndIf}

    ${NSD_CreateCheckbox} 12u 58u 100% 14u "Criar atalho no Menu Iniciar"
    Pop $CheckboxStartMenu
    ${If} $CreateStartMenuShortcut == "1"
      ${NSD_Check} $CheckboxStartMenu
    ${EndIf}

    nsDialogs::Show
  FunctionEnd

  Function CapiviewShortcutsPageLeave
    ${NSD_GetState} $CheckboxDesktop $CreateDesktopShortcut
    ${NSD_GetState} $CheckboxStartMenu $CreateStartMenuShortcut
  FunctionEnd
!macroend

!macro customInstall
  ${IfNot} ${Silent}
    ${If} $CreateDesktopShortcut != "1"
      WinShell::UninstShortcut "$newDesktopLink"
      Delete "$newDesktopLink"
    ${EndIf}

    ${If} $CreateStartMenuShortcut != "1"
      WinShell::UninstShortcut "$newStartMenuLink"
      Delete "$newStartMenuLink"
      ReadRegStr $R1 SHELL_CONTEXT "${INSTALL_REGISTRY_KEY}" MenuDirectory
      ${If} $R1 != ""
        RMDir "$SMPROGRAMS\$R1"
      ${EndIf}
      StrCpy $launchLink "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
    ${EndIf}
  ${EndIf}
!macroend
!endif
