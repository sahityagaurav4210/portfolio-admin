Import-Module "$PSScriptRoot/../helper.psm1" -Force

Write-ClackIntro -Title "CODING WORKS DEPLOYMENT SCRIPT"

$confirmDeploy = Read-ClackSelect -Prompt "Do you really want to deploy the application?" -Options @("Yes", "No") -DefaultIndex 0
if ($confirmDeploy -ne "Yes") {
    Write-ClackOutro -Message "Deployment cancelled." -IsError
    exit 0
}

$secretsPath = "$PSScriptRoot/../secrets.json"
Invoke-TwoFactorAuth -SecretsPath $secretsPath

Write-ClackStep -Message "Enter your CapRover credentials"
$uri = Read-ClackText -Prompt "Enter your CapRover host"
$appName = Read-ClackText -Prompt "Enter your app name"
$plainPwd = Read-ClackText -Prompt "Enter your CapRover password" -Secret

$baseImgInput = Read-ClackText -Prompt "Enter your Docker base image (e.g. username/image-name)"
$rawBaseImg = "$baseImgInput".Trim()
if ([string]::IsNullOrWhiteSpace($rawBaseImg)) {
    Write-ClackError -Message "Docker base image cannot be empty."
    Write-ClackOutro -Message "Deployment aborted." -IsError
    exit 1
}

$commitHash = (git rev-parse --short HEAD).Trim()
CheckCmdStatus -Msg "Failed to get latest git commit hash, exiting..."

$baseImgName = if ($rawBaseImg -match "^(.*):[^/]+$") { $Matches[1] } else { $rawBaseImg }
$taggedImgName = "${baseImgName}:${commitHash}"

Write-ClackStep -Message "Deploying image ($taggedImgName) to CapRover, please wait..."
caprover deploy -h "$uri" -p "$plainPwd" -i "$taggedImgName" --appName "$appName"
CheckCmdStatus -Msg "Deploy failed, exiting..."

Write-ClackOutro -Message "App deployed successfully 🚀🚀🚀🚀"
