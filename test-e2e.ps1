$job = Start-Job -ScriptBlock {
  Set-Location D:\projects\law-backend
  & node_modules\.bin\ts-node.cmd -r tsconfig-paths/register src/main.ts 2>&1
}
Start-Sleep 10

try {
  # 1. Login
  $loginBody = '{"username":"admin","password":"Admin1234!"}'
  $resp = Invoke-RestMethod -Uri 'http://localhost:8000/api/auth/login' -Method POST -Body $loginBody -ContentType 'application/json'
  Write-Host ("[PASS] Login - " + $resp.user.fullName + " (" + $resp.user.role + ")")
  $hdrs = @{Authorization=("Bearer " + $resp.access_token)}

  # 2. Organizations
  $orgs = Invoke-RestMethod -Uri 'http://localhost:8000/api/organizations' -Headers $hdrs
  Write-Host ("[PASS] Organizations - " + $orgs.Count + " items")

  # 3. Filter active orgs
  $active = Invoke-RestMethod -Uri 'http://localhost:8000/api/organizations?active=true' -Headers $hdrs
  Write-Host ("[PASS] Active organizations - " + $active.Count + " items")

  # 4. Inspection plans
  $plans = Invoke-RestMethod -Uri 'http://localhost:8000/api/inspection-plans?year=2026' -Headers $hdrs
  Write-Host ("[PASS] Inspection plans 2026 - " + $plans.total + " total")

  # 5. Inspections with type filter
  $planned = Invoke-RestMethod -Uri 'http://localhost:8000/api/inspections?year=2026&type=planned' -Headers $hdrs
  Write-Host ("[PASS] Planned inspections 2026 - " + $planned.total + " total")

  # 6. Violations
  $vio = Invoke-RestMethod -Uri 'http://localhost:8000/api/violations?year=2026' -Headers $hdrs
  Write-Host ("[PASS] Violations 2026 - " + $vio.total + " total, total amount: " + ($vio.items | Measure-Object -Property amount -Sum).Sum)

  # 7. Dashboard
  $dash = Invoke-RestMethod -Uri 'http://localhost:8000/api/dashboard/stats?year=2026' -Headers $hdrs
  Write-Host ("[PASS] Dashboard - plans:" + $dash.totalPlans + " violations:" + $dash.totalViolations + " pct:" + $dash.completionPct + "%")

  # 8. Token refresh
  $refreshBody = ('{"refresh_token":"' + $resp.refresh_token + '"}')
  $refreshed = Invoke-RestMethod -Uri 'http://localhost:8000/api/auth/refresh' -Method POST -Body $refreshBody -ContentType 'application/json'
  Write-Host ("[PASS] Token refresh - new token received")

  # 9. Logout
  $newHdrs = @{Authorization=("Bearer " + $refreshed.access_token)}
  Invoke-RestMethod -Uri 'http://localhost:8000/api/auth/logout' -Method POST -Headers $newHdrs | Out-Null
  Write-Host "[PASS] Logout"

  Write-Host "`nAll tests passed!"
} catch {
  Write-Host ("ERROR: " + $_.Exception.Message)
} finally {
  Stop-Job $job; Remove-Job $job
}
