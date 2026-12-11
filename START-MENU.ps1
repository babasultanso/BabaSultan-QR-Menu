$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path $PSScriptRoot).Path
$Ports = @(8765, 8766, 8767)
$Listener = $null
$Port = $null

foreach ($Candidate in $Ports) {
    try {
        $Listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Candidate)
        $Listener.Start()
        $Port = $Candidate
        break
    } catch {
        if ($Listener) { $Listener.Stop() }
        $Listener = $null
    }
}

if (-not $Listener) {
    Write-Host 'Could not find a free local port (8765-8767).' -ForegroundColor Red
    Read-Host 'Press Enter to close'
    exit 1
}

$Base = "http://127.0.0.1:$Port/"
Write-Host ''
Write-Host 'Baba Sultan QR Menu is running locally.' -ForegroundColor Green
Write-Host "Open: $Base" -ForegroundColor Cyan
Write-Host 'Keep this window open while viewing the menu.' -ForegroundColor Yellow
Write-Host 'Close this window to stop the local preview.'
Write-Host ''
Start-Process $Base

function Get-ContentType([string]$Path) {
    switch ([System.IO.Path]::GetExtension($Path).ToLowerInvariant()) {
        '.html' { 'text/html; charset=utf-8' }
        '.css'  { 'text/css; charset=utf-8' }
        '.js'   { 'application/javascript; charset=utf-8' }
        '.json' { 'application/json; charset=utf-8' }
        '.svg'  { 'image/svg+xml' }
        '.png'  { 'image/png' }
        '.jpg'  { 'image/jpeg' }
        '.jpeg' { 'image/jpeg' }
        '.webp' { 'image/webp' }
        '.ico'  { 'image/x-icon' }
        '.txt'  { 'text/plain; charset=utf-8' }
        default { 'application/octet-stream' }
    }
}

try {
    while ($Listener) {
        $Client = $Listener.AcceptTcpClient()
        $Reader = $null
        $Stream = $null
        try {
            $Stream = $Client.GetStream()
            $Reader = [System.IO.StreamReader]::new($Stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
            $RequestLine = $Reader.ReadLine()
            if (-not $RequestLine) { $Client.Close(); continue }
            while (($HeaderLine = $Reader.ReadLine()) -ne $null -and $HeaderLine -ne '') { }

            $Parts = $RequestLine.Split(' ')
            $Method = if ($Parts.Length -gt 0) { $Parts[0] } else { '' }
            $UrlPath = if ($Parts.Length -gt 1) { $Parts[1].Split('?')[0] } else { '/' }
            $Status = '200 OK'
            $Body = [byte[]]@()
            $Type = 'text/plain; charset=utf-8'

            if ($Method -ne 'GET' -and $Method -ne 'HEAD') {
                $Status = '405 Method Not Allowed'
                $Body = [System.Text.Encoding]::UTF8.GetBytes('Method not allowed')
            } else {
                $Decoded = [System.Uri]::UnescapeDataString($UrlPath)
                if ($Decoded -eq '/') { $Decoded = '/index.html' }
                $Relative = $Decoded.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
                $Target = [System.IO.Path]::GetFullPath((Join-Path $Root $Relative))
                $RootPrefix = $Root.TrimEnd([System.IO.Path]::DirectorySeparatorChar) + [System.IO.Path]::DirectorySeparatorChar

                if (-not $Target.StartsWith($RootPrefix, [System.StringComparison]::OrdinalIgnoreCase) -and $Target -ne (Join-Path $Root 'index.html')) {
                    $Status = '403 Forbidden'
                    $Body = [System.Text.Encoding]::UTF8.GetBytes('Forbidden')
                } elseif (Test-Path -LiteralPath $Target -PathType Leaf) {
                    $Body = [System.IO.File]::ReadAllBytes($Target)
                    $Type = Get-ContentType $Target
                } else {
                    $Status = '404 Not Found'
                    $Body = [System.Text.Encoding]::UTF8.GetBytes('File not found')
                }
            }

            $Reason = $Status.Substring(4)
            $Header = "HTTP/1.1 $Status`r`nContent-Type: $Type`r`nContent-Length: $($Body.Length)`r`nCache-Control: no-store`r`nConnection: close`r`nX-Content-Type-Options: nosniff`r`n`r`n"
            $HeaderBytes = [System.Text.Encoding]::ASCII.GetBytes($Header)
            $Stream.Write($HeaderBytes, 0, $HeaderBytes.Length)
            if ($Method -ne 'HEAD' -and $Body.Length -gt 0) { $Stream.Write($Body, 0, $Body.Length) }
            $Stream.Flush()
        } catch {
            Write-Host "Request error: $($_.Exception.Message)" -ForegroundColor DarkYellow
        } finally {
            if ($Reader) { $Reader.Dispose() }
            if ($Client) { $Client.Close() }
        }
    }
} finally {
    if ($Listener) { $Listener.Stop() }
}
