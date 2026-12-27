$ProgressPreference = 'SilentlyContinue'
$base = "http://localhost:3000"
$pw = $env:SEED_PASSWORD
if (-not $pw) {
  Write-Error "Set env SEED_PASSWORD sebelum menjalankan auth-test.ps1"
  exit 1
}

Write-Host "1. Register email sudah ada (harus 409):"
try {
  $r = Invoke-WebRequest -UseBasicParsing -Uri "$base/api/auth/register" -Method Post `
    -Body "{`"name`":`"test`",`"email`":`"manager@kreatif.id`",`"password`":`"$pw`"}" `
    -ContentType "application/json"
  Write-Host "   HTTP $($r.StatusCode) $($r.Content)"
} catch {
  $resp = $_.Exception.Response
  $reader = [System.IO.StreamReader]::new($resp.GetResponseStream())
  $body = $reader.ReadToEnd()
  Write-Host "   HTTP $([int]$resp.StatusCode) $body"
}

Write-Host "2. Register email baru (harus 201):"
try {
  $r = Invoke-WebRequest -UseBasicParsing -Uri "$base/api/auth/register" -Method Post `
    -Body "{`"name`":`"Test Baru`",`"email`":`"testbaru@kreatif.id`",`"password`":`"$pw`"}" `
    -ContentType "application/json"
  Write-Host "   HTTP $($r.StatusCode) OK"
} catch {
  $resp = $_.Exception.Response
  $reader = [System.IO.StreamReader]::new($resp.GetResponseStream())
  Write-Host "   HTTP $([int]$resp.StatusCode) $($reader.ReadToEnd())"
}

Write-Host "3. Login admin (harus 200):"
try {
  $r = Invoke-WebRequest -UseBasicParsing -Uri "$base/api/auth/login" -Method Post `
    -Body "{`"email`":`"admin@kreatif.id`",`"password`":`"$pw`"}" `
    -ContentType "application/json"
  Write-Host "   HTTP $($r.StatusCode) $($r.Content.Substring(0,80))"
} catch {
  $resp = $_.Exception.Response
  $reader = [System.IO.StreamReader]::new($resp.GetResponseStream())
  Write-Host "   HTTP $([int]$resp.StatusCode) $($reader.ReadToEnd())"
}

Write-Host "4. Login manager (harus 200):"
try {
  $r = Invoke-WebRequest -UseBasicParsing -Uri "$base/api/auth/login" -Method Post `
    -Body "{`"email`":`"manager@kreatif.id`",`"password`":`"$pw`"}" `
    -ContentType "application/json"
  Write-Host "   HTTP $($r.StatusCode) $($r.Content.Substring(0,80))"
} catch {
  $resp = $_.Exception.Response
  $reader = [System.IO.StreamReader]::new($resp.GetResponseStream())
  Write-Host "   HTTP $([int]$resp.StatusCode) $($reader.ReadToEnd())"
}

Write-Host "5. Login hrd (harus 200):"
try {
  $r = Invoke-WebRequest -UseBasicParsing -Uri "$base/api/auth/login" -Method Post `
    -Body "{`"email`":`"hrd@kreatif.id`",`"password`":`"$pw`"}" `
    -ContentType "application/json"
  Write-Host "   HTTP $($r.StatusCode) $($r.Content.Substring(0,80))"
} catch {
  $resp = $_.Exception.Response
  $reader = [System.IO.StreamReader]::new($resp.GetResponseStream())
  Write-Host "   HTTP $([int]$resp.StatusCode) $($reader.ReadToEnd())"
}

Write-Host "6. Login password salah (harus 401):"
try {
  $r = Invoke-WebRequest -UseBasicParsing -Uri "$base/api/auth/login" -Method Post `
    -Body '{"email":"admin@kreatif.id","password":"salah"}' `
    -ContentType "application/json"
  Write-Host "   HTTP $($r.StatusCode)"
} catch {
  $resp = $_.Exception.Response
  $reader = [System.IO.StreamReader]::new($resp.GetResponseStream())
  Write-Host "   HTTP $([int]$resp.StatusCode) $($reader.ReadToEnd())"
}

# Cleanup
Write-Host "Cleanup..."
$ws = New-Object Microsoft.PowerShell.Commands.WebRequestSession
Invoke-RestMethod -Uri "$base/api/auth/login" -Method Post `
  -Body "{`"email`":`"admin@kreatif.id`",`"password`":`"$pw`"}" `
  -ContentType "application/json" -WebSession $ws | Out-Null
$users = (Invoke-RestMethod -Uri "$base/api/users" -WebSession $ws).users
$testUser = $users | Where-Object { $_.email -eq "testbaru@kreatif.id" }
if ($testUser) {
  Invoke-RestMethod -Uri "$base/api/users/$($testUser.id)" -Method Delete -WebSession $ws | Out-Null
  Write-Host "Deleted testbaru@kreatif.id"
}
