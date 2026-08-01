$srcDir = "c:\Users\J.Gaztambide\Documents\Repositorios\App Gestão financeira\remix-of-mamut-rebuild-project-main\src"
$files = Get-ChildItem -Path $srcDir -Recurse -Include "*.tsx","*.ts"

foreach ($f in $files) {
    $bytes = [System.IO.File]::ReadAllBytes($f.FullName)
    $hasCorruption = $false
    for ($i = 0; $i -lt $bytes.Length - 2; $i++) {
        if ($bytes[$i] -eq 0xEF -and $bytes[$i+1] -eq 0xBF -and $bytes[$i+2] -eq 0xBD) {
            $hasCorruption = $true
            break
        }
    }
    if ($hasCorruption) {
        Write-Host $f.FullName
    }
}
