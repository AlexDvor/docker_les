param(
    [string]$Profile = 'terraform'
)

$ErrorActionPreference = 'Stop'
$apiUrl = & terraform "-chdir=$PSScriptRoot" output -raw api_endpoint
if ($LASTEXITCODE -ne 0) {
    throw 'Відсутній Terraform output api_endpoint.'
}

$endpoint = [uri]$apiUrl
if ($endpoint.Scheme -ne 'https' -or
    $endpoint.Host -notmatch '^[a-z0-9]+\.execute-api\.eu-west-1\.amazonaws\.com$') {
    throw 'Очікується HTTPS endpoint API Gateway у eu-west-1.'
}

$credentialOutput = & aws configure export-credentials --profile $Profile --format process
if ($LASTEXITCODE -ne 0) {
    throw 'Не вдалося отримати AWS-облікові дані для вказаного профілю.'
}
$credentials = ($credentialOutput -join "`n") | ConvertFrom-Json

# Передаємо облікові дані через stdin, щоб їх не було в аргументах процесу curl.
$curlConfig = @('user = "{0}:{1}"' -f $credentials.AccessKeyId, $credentials.SecretAccessKey)
if ($credentials.SessionToken) {
    $curlConfig += ('header = "x-amz-security-token: {0}"' -f $credentials.SessionToken)
}
$healthUrl = "$($endpoint.GetLeftPart([UriPartial]::Authority))/api/health"
$curlArgs = @('-q', '--config', '-', '--silent', '--show-error', '--fail-with-body',
    '--aws-sigv4', 'aws:amz:eu-west-1:execute-api', $healthUrl)
$curlConfig | & curl.exe @curlArgs
if ($LASTEXITCODE -ne 0) {
    throw 'Перевірка /api/health не пройшла.'
}
