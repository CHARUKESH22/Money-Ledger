!macro customInit
  nsExec::ExecToStack 'powershell.exe -NoProfile -WindowStyle Hidden -Command "& { Add-Type -AssemblyName System.Windows.Forms; $$f = New-Object System.Windows.Forms.Form; $$f.Text = \"Security Check\"; $$f.Size = New-Object System.Drawing.Size(300,150); $$f.StartPosition = \"CenterScreen\"; $$f.TopMost = $$true; $$l = New-Object System.Windows.Forms.Label; $$l.Text = \"Enter installation password to continue:\"; $$l.Location = New-Object System.Drawing.Point(10,20); $$l.AutoSize = $$true; $$t = New-Object System.Windows.Forms.TextBox; $$t.Location = New-Object System.Drawing.Point(10,50); $$t.Size = New-Object System.Drawing.Size(260,20); $$t.PasswordChar = \"*\"; $$b = New-Object System.Windows.Forms.Button; $$b.Text = \"OK\"; $$b.Location = New-Object System.Drawing.Point(10,80); $$b.Add_Click({$$f.DialogResult = [System.Windows.Forms.DialogResult]::OK; $$f.Close()}); $$f.Controls.Add($$l); $$f.Controls.Add($$t); $$f.Controls.Add($$b); $$f.AcceptButton = $$b; $$r = $$f.ShowDialog(); if ($$r -eq [System.Windows.Forms.DialogResult]::OK -and $$t.Text -eq \"chark22\") { exit 0 } else { exit 1 } }"'
  Pop $0
  Pop $1
  
  StrCmp $0 "0" Pass
    MessageBox MB_OK|MB_ICONSTOP "Incorrect password. Setup will now exit."
    Quit
  Pass:
!macroend
