$job = Start-Job -ScriptBlock {
  Set-Location D:\projects\law-backend
  & node_modules\.bin\ts-node.cmd -r tsconfig-paths/register src/main.ts 2>&1
}
Start-Sleep 10

try {
  $loginBody = '{"username":"admin","password":"Admin1234!"}'
  $loginResp = Invoke-RestMethod -Uri 'http://localhost:8000/api/auth/login' -Method POST -Body $loginBody -ContentType 'application/json'
  Write-Host ("Login OK. User: " + $loginResp.user.fullName + ", Role: " + $loginResp.user.role)

  $token = $loginResp.access_token
  $hdrs = @{Authorization=("Bearer " + $token)}

  $orgs = Invoke-RestMethod -Uri 'http://localhost:8000/api/organizations' -Headers $hdrs
  Write-Host ("Organizations: " + $orgs.Count + " items")

  $dash = Invoke-RestMethod -Uri 'http://localhost:8000/api/dashboard/stats?year=2026' -Headers $hdrs
  Write-Host ("Dashboard 2026 - Plans: " + $dash.totalPlans + ", Violations: " + $dash.totalViolations + ", Amount: " + $dash.totalAmount)

  $ins = Invoke-RestMethod -Uri 'http://localhost:8000/api/inspections?year=2026' -Headers $hdrs
  Write-Host ("Inspections 2026: " + $ins.total + " total, " + $ins.items.Count + " returned")

  $vio = Invoke-RestMethod -Uri 'http://localhost:8000/api/violations?year=2026' -Headers $hdrs
  Write-Host ("Violations 2026: " + $vio.total + " total")

  Write-Host "`nAll tests passed!"
} catch {
  Write-Host ("ERROR: " + $_.Exception.Message)
  Get-Job | Receive-Job
} finally {
  Stop-Job $job
  Remove-Job $job
}
