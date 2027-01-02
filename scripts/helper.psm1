$script:Esc = [char]27
$script:Cyan = "$($script:Esc)[36m"
$script:Green = "$($script:Esc)[32m"
$script:Red = "$($script:Esc)[31m"
$script:Yellow = "$($script:Esc)[33m"
$script:Dim = "$($script:Esc)[2m"
$script:Bold = "$($script:Esc)[1m"
$script:Reset = "$($script:Esc)[0m"
$script:ClearLine = "$($script:Esc)[K"

$script:SymTop = [char]0x250C      # ┌
$script:SymBar = [char]0x2502      # │
$script:SymBot = [char]0x2514      # └
$script:SymActive = [char]0x25C6   # ◆
$script:SymDone = [char]0x25C7     # ◇
$script:SymRadioOn = [char]0x25CF  # ●
$script:SymRadioOff = [char]0x25CB # ○
$script:SymWarn = [char]0x25B2     # ▲
$script:SymErr = [char]0x25A0      # ■
$script:SymSpin = [char]0x25F7     # ◷

function Convert-SecureStringToPlainText {
    param (
        [System.Security.SecureString]$SecureString
    )

    $ptr = [System.Runtime.InteropServices.Marshal]::SecureStringToGlobalAllocUnicode($SecureString)
    try {
        [System.Runtime.InteropServices.Marshal]::PtrToStringUni($ptr)
    }
    finally {
        [System.Runtime.InteropServices.Marshal]::ZeroFreeGlobalAllocUnicode($ptr)
    }
}

function CheckCmdStatus {
    param (
        [string]$Msg
    )
    if ($LASTEXITCODE -ne 0) {
        Write-ClackError -Message $Msg
        Write-ClackOutro -Message "Deployment failed." -IsError
        exit $LASTEXITCODE
    }
}

function Write-ClackIntro {
    param (
        [string]$Title = "CODING WORKS DEPLOYMENT"
    )
    Write-Host ""
    Write-Host "$($script:Dim)$($script:SymTop)$($script:Reset)  $($script:Bold)$($script:Cyan)$Title$($script:Reset)"
    Write-Host "$($script:Dim)$($script:SymBar)$($script:Reset)"
}

function Write-ClackOutro {
    param (
        [string]$Message,
        [switch]$IsError
    )
    $color = if ($IsError) { $script:Red } else { $script:Green }
    Write-Host "$($script:Dim)$($script:SymBot)$($script:Reset)  $color$Message$($script:Reset)"
    Write-Host ""
}

function Write-ClackStep {
    param (
        [string]$Message
    )
    Write-Host "$($script:Green)$($script:SymDone)$($script:Reset)  $($script:Bold)$Message$($script:Reset)"
    Write-Host "$($script:Dim)$($script:SymBar)$($script:Reset)"
}

function Write-ClackInfo {
    param (
        [string]$Message
    )
    Write-Host "$($script:Dim)$($script:SymBar)$($script:Reset)  $($script:Dim)$Message$($script:Reset)"
}

function Write-ClackWarn {
    param (
        [string]$Message
    )
    Write-Host "$($script:Yellow)$($script:SymWarn)$($script:Reset)  $($script:Yellow)$Message$($script:Reset)"
    Write-Host "$($script:Dim)$($script:SymBar)$($script:Reset)"
}

function Write-ClackError {
    param (
        [string]$Message
    )
    Write-Host "$($script:Red)$($script:SymErr)$($script:Reset)  $($script:Red)$Message$($script:Reset)"
    Write-Host "$($script:Dim)$($script:SymBar)$($script:Reset)"
}

function Read-ClackSelect {
    param (
        [Parameter(Mandatory = $true)]
        [string]$Prompt,
        [Parameter(Mandatory = $true)]
        [string[]]$Options,
        [int]$DefaultIndex = 0
    )

    if ([Console]::IsInputRedirected) {
        Write-Host "$($script:Cyan)$($script:SymActive)$($script:Reset)  $($script:Bold)$Prompt$($script:Reset)"
        for ($i = 0; $i -lt $Options.Count; $i++) {
            Write-Host "$($script:Dim)$($script:SymBar)$($script:Reset)  [$($i + 1)] $($Options[$i])"
        }
        $choice = Read-Host "$($script:Dim)$($script:SymBar)$($script:Reset)  Select option (1-$($Options.Count))"
        $idx = 0
        if ([int]::TryParse($choice, [ref]$idx) -and $idx -ge 1 -and $idx -le $Options.Count) {
            return $Options[$idx - 1]
        }
        return $Options[$DefaultIndex]
    }

    $selected = $DefaultIndex
    $totalLines = $Options.Count + 2

    function Render-Options {
        param ([int]$ActiveIndex)
        Write-Host "$($script:Cyan)$($script:SymActive)$($script:Reset)  $($script:Bold)$Prompt$($script:Reset)"
        for ($i = 0; $i -lt $Options.Count; $i++) {
            if ($i -eq $ActiveIndex) {
                Write-Host "$($script:Cyan)$($script:SymBar)$($script:Reset)  $($script:Green)$($script:SymRadioOn)$($script:Reset) $($Options[$i])$($script:ClearLine)"
            }
            else {
                Write-Host "$($script:Cyan)$($script:SymBar)$($script:Reset)  $($script:Dim)$($script:SymRadioOff) $($Options[$i])$($script:Reset)$($script:ClearLine)"
            }
        }
        Write-Host "$($script:Cyan)$($script:SymBot)$($script:Reset)  $($script:Dim)(Use Up/Down arrows, Enter to select, Esc to cancel)$($script:Reset)$($script:ClearLine)"
    }

    Render-Options -ActiveIndex $selected

    while ($true) {
        $key = [Console]::ReadKey($true)
        switch ($key.Key) {
            'UpArrow' {
                $selected = if ($selected -le 0) { $Options.Count - 1 } else { $selected - 1 }
            }
            'DownArrow' {
                $selected = if ($selected -ge ($Options.Count - 1)) { 0 } else { $selected + 1 }
            }
            'Enter' {
                Write-Host "$($script:Esc)[$($totalLines)A" -NoNewline
                Write-Host "$($script:Green)$($script:SymDone)$($script:Reset)  $($script:Bold)$Prompt$($script:Reset)$($script:ClearLine)"
                Write-Host "$($script:Dim)$($script:SymBar)$($script:Reset)  $($script:Dim)$($Options[$selected])$($script:Reset)$($script:ClearLine)"
                for ($i = 2; $i -lt $totalLines; $i++) {
                    Write-Host "$($script:ClearLine)"
                }
                Write-Host "$($script:Esc)[$($totalLines - 2)A" -NoNewline
                Write-Host "$($script:Dim)$($script:SymBar)$($script:Reset)"
                return $Options[$selected]
            }
            'Escape' {
                Write-Host "$($script:Esc)[$($totalLines)A" -NoNewline
                for ($i = 0; $i -lt $totalLines; $i++) {
                    Write-Host "$($script:ClearLine)"
                }
                Write-Host "$($script:Esc)[$($totalLines)A" -NoNewline
                Write-ClackError -Message "Operation cancelled."
                Write-ClackOutro -Message "Deployment cancelled." -IsError
                exit 0
            }
            default {
                continue
            }
        }

        Write-Host "$($script:Esc)[$($totalLines)A" -NoNewline
        Render-Options -ActiveIndex $selected
    }
}

function Read-ClackText {
    param (
        [Parameter(Mandatory = $true)]
        [string]$Prompt,
        [switch]$Secret,
        [string]$Hint = "",
        [switch]$NoDefaultCancelHint,
        [string[]]$CancelTokens = @("q", "cancel")
    )

    $effectiveHint = if ($Hint) {
        $Hint
    }
    elseif (-not $NoDefaultCancelHint) {
        "type 'q' to cancel"
    }
    else {
        ""
    }

    $hintText = if ($effectiveHint) { " $($script:Dim)($effectiveHint)$($script:Reset)" } else { "" }
    Write-Host "$($script:Cyan)$($script:SymActive)$($script:Reset)  $($script:Bold)$Prompt$($script:Reset)$hintText"
    Write-Host "$($script:Cyan)$($script:SymBar)$($script:Reset)  " -NoNewline

    if ($Secret) {
        $secure = Read-Host -AsSecureString
        $value = Convert-SecureStringToPlainText -SecureString $secure
        $display = if ($value) { "********" } else { "(empty)" }
    }
    else {
        $value = Read-Host
        $display = if ($value) { $value } else { "(empty)" }
    }

    if (-not [Console]::IsInputRedirected) {
        Write-Host "$($script:Esc)[2A" -NoNewline
        Write-Host "$($script:Green)$($script:SymDone)$($script:Reset)  $($script:Bold)$Prompt$($script:Reset)$($script:ClearLine)"
        Write-Host "$($script:Dim)$($script:SymBar)$($script:Reset)  $($script:Dim)$display$($script:Reset)$($script:ClearLine)"
    }
    Write-Host "$($script:Dim)$($script:SymBar)$($script:Reset)"

    $trimmedLower = "$value".Trim().ToLower()
    if ($CancelTokens -contains $trimmedLower) {
        Write-ClackOutro -Message "Deployment cancelled by user." -IsError
        exit 0
    }

    return $value
}

function Get-MfaConfig {
    param (
        [Parameter(Mandatory = $true)]
        [string]$SecretsPath
    )

    if (-not (Test-Path -Path $SecretsPath)) {
        Write-ClackError -Message "secrets.json not found at: $SecretsPath"
        Write-ClackInfo -Message 'Expected JSON format: { "x-api-key": "your-api-key", "api-base-url": "https://api.scriptsmfa.codingworks.in/api/v1" }'
        Write-ClackOutro -Message "Deployment aborted." -IsError
        exit 1
    }

    $rawContent = Get-Content -Path $SecretsPath -Raw
    if ([string]::IsNullOrWhiteSpace($rawContent)) {
        Write-ClackError -Message "secrets.json is empty at: $SecretsPath"
        Write-ClackInfo -Message 'Expected JSON format: { "x-api-key": "your-api-key", "api-base-url": "https://api.scriptsmfa.codingworks.in/api/v1" }'
        Write-ClackOutro -Message "Deployment aborted." -IsError
        exit 1
    }

    try {
        $secrets = $rawContent | ConvertFrom-Json
    }
    catch {
        Write-ClackError -Message "Failed to parse secrets.json as valid JSON: $($_.Exception.Message)"
        Write-ClackOutro -Message "Deployment aborted." -IsError
        exit 1
    }

    $apiKey = $null
    $candidateKeys = @('x-api-key', 'xApiKey', 'apiKey', 'api_key', 'MFA_API_KEY', 'key')
    foreach ($keyName in $candidateKeys) {
        if ($secrets.PSObject.Properties[$keyName]) {
            $val = "$($secrets.$keyName)".Trim()
            if (-not [string]::IsNullOrWhiteSpace($val)) {
                $apiKey = $val
                break
            }
        }
    }

    if (-not $apiKey) {
        Write-ClackError -Message "API key not found in secrets.json."
        Write-ClackInfo -Message 'Please add "x-api-key": "<your-api-key>" to secrets.json.'
        Write-ClackOutro -Message "Deployment aborted." -IsError
        exit 1
    }

    $baseUri = $null
    $candidateUriKeys = @('api-base-url', 'apiBaseUri', 'apiBaseUrl', 'baseUri', 'baseUrl', 'mfaBaseUri', 'mfaBaseUrl', 'API_BASE_URI', 'API_BASE_URL')
    foreach ($uriKey in $candidateUriKeys) {
        if ($secrets.PSObject.Properties[$uriKey]) {
            $val = "$($secrets.$uriKey)".Trim().TrimEnd('/')
            if (-not [string]::IsNullOrWhiteSpace($val)) {
                $baseUri = $val
                break
            }
        }
    }

    if (-not $baseUri) {
        Write-ClackError -Message "API base URL not found in secrets.json."
        Write-ClackInfo -Message 'Please add "api-base-url": "https://api.scriptsmfa.codingworks.in/api/v1" to secrets.json.'
        Write-ClackOutro -Message "Deployment aborted." -IsError
        exit 1
    }

    return @{
        ApiKey  = $apiKey
        BaseUri = $baseUri
    }
}

function Get-MfaApiKey {
    param (
        [Parameter(Mandatory = $true)]
        [string]$SecretsPath
    )
    return (Get-MfaConfig -SecretsPath $SecretsPath).ApiKey
}

function Invoke-MfaApi {
    param (
        [Parameter(Mandatory = $true)]
        [string]$Uri,
        [Parameter(Mandatory = $true)]
        [string]$ApiKey,
        [ValidateSet("Get", "Post")]
        [string]$Method = "Post",
        [hashtable]$Body = $null
    )

    $headers = @{
        "x-api-key" = $ApiKey
    }

    try {
        $params = @{
            Uri         = $Uri
            Method      = $Method
            Headers     = $headers
            ErrorAction = "Stop"
        }
        if ($null -ne $Body) {
            $params["ContentType"] = "application/json"
            $params["Body"] = ($Body | ConvertTo-Json -Depth 5 -Compress)
        }

        $response = Invoke-RestMethod @params
        return @{
            Success  = $true
            Response = $response
            Error    = $null
        }
    }
    catch {
        $errorMessage = $_.Exception.Message
        $rawErrorBody = $null

        if ($_.ErrorDetails -and $_.ErrorDetails.Message) {
            $rawErrorBody = $_.ErrorDetails.Message
        }
        elseif ($_.Exception.Response) {
            try {
                $stream = $_.Exception.Response.GetResponseStream()
                if ($stream) {
                    $reader = New-Object System.IO.StreamReader($stream)
                    $rawErrorBody = $reader.ReadToEnd()
                    $reader.Close()
                }
            }
            catch {
                # Ignore stream read failures
            }
        }

        if ($rawErrorBody) {
            try {
                $parsedErr = $rawErrorBody | ConvertFrom-Json
                if ($parsedErr.message) {
                    $errorMessage = $parsedErr.message
                }
                elseif ($parsedErr.error) {
                    $errorMessage = $parsedErr.error
                }
            }
            catch {
                $errorMessage = $rawErrorBody
            }
        }

        return @{
            Success  = $false
            Response = $null
            Error    = $errorMessage
        }
    }
}

function Invoke-TwoFactorAuth {
    param (
        [Parameter(Mandatory = $true)]
        [string]$SecretsPath
    )

    $mfaConfig = Get-MfaConfig -SecretsPath $SecretsPath
    $apiKey = $mfaConfig.ApiKey
    $baseUri = $mfaConfig.BaseUri

    $sendOtpUrl = "$baseUri/sms/send-otp"
    $verifyOtpUrl = "$baseUri/sms/verify-otp"

    function Send-OtpRequest {
        Write-Host "$($script:Cyan)$($script:SymSpin)$($script:Reset)  Sending 2FA OTP to sysadmin..." -NoNewline
        $res = Invoke-MfaApi -Uri $sendOtpUrl -ApiKey $apiKey -Method "Get"
        if (-not $res.Success -or -not $res.Response -or $res.Response.status -ne "success" -or -not $res.Response.data.otpId) {
            Write-Host "`r$($script:ClearLine)" -NoNewline
            $errMsg = if ($res.Error) { $res.Error } elseif ($res.Response.message) { $res.Response.message } else { "Failed to send OTP." }
            Write-ClackError -Message "2FA Send OTP failed: $errMsg"
            Write-ClackOutro -Message "Deployment aborted." -IsError
            exit 1
        }
        Write-Host "`r$($script:Green)$($script:SymDone)$($script:Reset)  $($res.Response.message) $($script:Dim)(Request ID: $($res.Response.requestId))$($script:Reset)$($script:ClearLine)"
        Write-Host "$($script:Dim)$($script:SymBar)$($script:Reset)"
        return "$($res.Response.data.otpId)"
    }

    $otpId = Send-OtpRequest

    while ($true) {
        $otpInput = Read-ClackText -Prompt "Enter 2FA OTP" -Hint "type 'r' to resend, 'q' to cancel"
        $trimmed = "$otpInput".Trim()

        if ([string]::IsNullOrWhiteSpace($trimmed)) {
            Write-ClackWarn -Message "OTP cannot be empty. Please try again."
            continue
        }

        if ($trimmed.ToLower() -eq "q" -or $trimmed.ToLower() -eq "cancel") {
            Write-ClackOutro -Message "Deployment cancelled by user." -IsError
            exit 0
        }

        if ($trimmed.ToLower() -eq "r" -or $trimmed.ToLower() -eq "resend") {
            $otpId = Send-OtpRequest
            continue
        }

        Write-Host "$($script:Cyan)$($script:SymSpin)$($script:Reset)  Verifying OTP..." -NoNewline
        $verifyRes = Invoke-MfaApi -Uri $verifyOtpUrl -ApiKey $apiKey -Body @{
            otpId = $otpId
            otp   = $trimmed
        }

        if (-not $verifyRes.Success -or -not $verifyRes.Response -or $verifyRes.Response.status -ne "success") {
            Write-Host "`r$($script:ClearLine)" -NoNewline
            $errMsg = if ($verifyRes.Error) { $verifyRes.Error } elseif ($verifyRes.Response.message) { $verifyRes.Response.message } else { "OTP verification failed." }
            Write-ClackError -Message "2FA Verification failed: $errMsg"
            Write-ClackOutro -Message "Deployment aborted due to failed 2FA." -IsError
            exit 1
        }

        Write-Host "`r$($script:Green)$($script:SymDone)$($script:Reset)  $($verifyRes.Response.message)$($script:ClearLine)"
        Write-Host "$($script:Dim)$($script:SymBar)$($script:Reset)"
        break
    }
}

function Read-BuildArgs {
    param (
        [string]$Prompt = "Do you want to add build arguments?"
    )

    $choice = Read-ClackSelect -Prompt $Prompt -Options @("No", "Yes", "Cancel") -DefaultIndex 0
    if ($choice -eq "Cancel") {
        Write-ClackOutro -Message "Deployment cancelled by user." -IsError
        exit 0
    }
    if ($choice -ne "Yes") {
        return @()
    }

    $argsList = @()
    while ($true) {
        $keyName = Read-ClackText -Prompt "Build arg key name" -Hint "type 'q' to finish, 'cancel' to abort" -CancelTokens @("cancel")
        if ([string]::IsNullOrWhiteSpace($keyName) -or "$keyName".Trim().ToLower() -eq "q") {
            break
        }
        $keyName = "$keyName".Trim()
        $value = Read-ClackText -Prompt "Value for '$keyName'"
        $argsList += "--build-arg $keyName=$value"
    }
    return $argsList
}

function Invoke-CaproverDeployInteractive {
    param (
        [string]$ImageName = "",
        [string]$BranchName = ""
    )

    Write-ClackStep -Message "Deploying the app to CapRover, please wait..."

    $uri = Read-ClackText -Prompt "Enter your CapRover host"
    $appName = Read-ClackText -Prompt "Enter your app name"
    $plainPwd = Read-ClackText -Prompt "Enter your CapRover password" -Secret

    if ($BranchName) {
        caprover deploy -h "$uri" -p "$plainPwd" --appName "$appName" --branch "$BranchName"
    }
    else {
        caprover deploy -h "$uri" -p "$plainPwd" -i "$ImageName" --appName "$appName"
    }
    CheckCmdStatus -Msg "Deploy failed, exiting..."
}

Export-ModuleMember -Function `
    Convert-SecureStringToPlainText, `
    CheckCmdStatus, `
    Write-ClackIntro, `
    Write-ClackOutro, `
    Write-ClackStep, `
    Write-ClackInfo, `
    Write-ClackWarn, `
    Write-ClackError, `
    Read-ClackSelect, `
    Read-ClackText, `
    Get-MfaConfig, `
    Get-MfaApiKey, `
    Invoke-MfaApi, `
    Invoke-TwoFactorAuth, `
    Read-BuildArgs, `
    Invoke-CaproverDeployInteractive
