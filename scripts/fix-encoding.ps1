# Fix corrupted Unicode/Emoji characters in .tsx/.ts files
# The corruption happened when files were copied with wrong encoding

$srcDir = "c:\Users\J.Gaztambide\Documents\Repositorios\App Gestão financeira\remix-of-mamut-rebuild-project-main\src"

# Map of corrupted byte sequences -> correct replacements
$replacements = @{
    # Em-dash (U+2014) corrupted
    "—" = "—"
    "—" = "—"
    # Various corrupted patterns found
    "â€"" = "—"
    "â€"" = "—"
    "â€œ" = "`""
    "â€" = "`""  
}

$files = Get-ChildItem -Path $srcDir -Recurse -Include "*.tsx","*.ts"
$fixedCount = 0

foreach ($file in $files) {
    $content = [System.IO.File]::ReadAllText($file.FullName, [System.Text.Encoding]::UTF8)
    $original = $content
    
    foreach ($key in $replacements.Keys) {
        $content = $content.Replace($key, $replacements[$key])
    }
    
    if ($content -ne $original) {
        [System.IO.File]::WriteAllText($file.FullName, $content, (New-Object System.Text.UTF8Encoding $true))
        $fixedCount++
        Write-Host "Fixed: $($file.FullName)"
    }
}

Write-Host "`nTotal files fixed: $fixedCount"
