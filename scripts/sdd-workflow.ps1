[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [ValidateSet('start', 'resume')]
    [string]$Action,
    [string]$Feature,
    [string]$RunId,
    [string[]]$WorkflowInput = @(),
    [ValidateSet('approve', 'reject', 'commit', 'skip')]
    [string]$Verdict
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
if ((Get-Location).Path -ne $root) {
    throw 'Run this script from the repository root.'
}

$gates = @{
    'review-spec' = 'spec_review'
    'review-plan' = 'plan_review'
    'review-analysis' = 'analysis_review'
    'review-validation' = 'validation_review'
    'approve-pr' = 'pr_approval'
    'approve-jira-subtasks' = 'jira_approval'
    'approve-jira-review-status' = 'jira_status_approval'
}
foreach ($stage in @('specify', 'clarify', 'plan', 'tasks', 'checklist', 'analyze', 'implementation', 'validation')) {
    $gates["commit_$stage"] = "commit_$stage"
}
$startKeys = @('mode', 'description', 'persistence', 'ui', 'base', 'pr_title', 'pr_body_file', 'jira_subtasks', 'jira_site', 'jira_parent')
$resumeKeys = @('pr_title', 'pr_body_file')
$argsList = @('workflow')

if ($Action -eq 'start') {
    if (-not $Feature -or $RunId -or $Verdict) {
        throw 'Start requires -Feature and does not accept -RunId or -Verdict.'
    }
    $argsList += @('run', '.\workflows\sdd-delivery\workflow.yml', '-i', "feature=$($Feature -replace '\\', '/')")
    $checkpointDir = ".specify/workflows/runs/delivery-$([guid]::NewGuid().ToString('N'))"
    $argsList += @('-i', "checkpoint_dir=$checkpointDir")
    $allowedKeys = $startKeys
} else {
    if ($Feature -or -not $RunId -or $RunId -notmatch '^[A-Za-z0-9_-]+$') {
        throw 'Resume requires a valid -RunId and does not accept -Feature.'
    }
    $statusText = & specify workflow status $RunId --json
    if ($LASTEXITCODE -ne 0) { throw 'Unable to read workflow status.' }
    $status = $statusText | ConvertFrom-Json
    if ($status.workflow_id -ne 'sdd-delivery' -or $status.status -notin @('paused', 'failed')) {
        throw 'Run must be a paused or failed SDD delivery workflow.'
    }
    $inputsPath = Join-Path $root ".specify\workflows\runs\$RunId\inputs.json"
    $stored = Get-Content -LiteralPath $inputsPath -Raw | ConvertFrom-Json
    $Feature = $stored.inputs.feature
    if (-not $Feature) { throw 'The run has no stored feature.' }
    $checkpointDir = $stored.inputs.checkpoint_dir
    if ($checkpointDir -notmatch '^\.specify/workflows/runs/delivery-[a-f0-9]{32}$') {
        throw 'This run predates commit/Jira checkpoints. Start a new existing-feature run with the updated workflow.'
    }
    $argsList += @('resume', $RunId)
    $allowedKeys = $resumeKeys
    if ($WorkflowInput.Count -and (-not $status.gate -or $status.gate.step_id -ne 'approve-pr')) {
        throw 'PR title/body overrides can only be supplied at the PR approval gate.'
    }
    if ($Verdict) {
        if ($status.status -ne 'paused' -or -not $status.gate -or -not $gates.ContainsKey($status.gate.step_id)) {
            throw 'A verdict can only be supplied for the active approval/checkpoint gate.'
        }
        if ($Verdict -notin $status.gate.options) {
            throw "The active gate accepts: $($status.gate.options -join ', ')."
        }
        $argsList += @('-i', "$($gates[$status.gate.step_id])=$Verdict")
    }
}

foreach ($entry in $WorkflowInput) {
    $parts = $entry -split '=', 2
    if ($parts.Count -ne 2 -or $parts[0] -notin $allowedKeys) {
        throw "Unsupported workflow input: $entry"
    }
    $argsList += @('-i', $entry)
}

$python = Get-Command python -ErrorAction Stop
$integration = Get-Content -LiteralPath '.specify\integration.json' -Raw | ConvertFrom-Json
if ($integration.default_integration -ne 'copilot' -or
    $integration.integration_settings.copilot.parsed_options.skills -ne $true) {
    throw 'SDD delivery requires the Copilot integration in skills mode.'
}
if (-not (Test-Path -LiteralPath '.github\agents\sdd-delivery.agent.md' -PathType Leaf)) {
    throw 'The sdd-delivery custom agent is missing.'
}
$agentArgs = & $python.Source '.\scripts\sdd_delivery.py' agent-args
if ($LASTEXITCODE -ne 0) { throw 'Unable to configure the SDD delivery agent.' }

$envNames = @(
    'SPECIFY_FEATURE_DIRECTORY',
    'SPECKIT_COPILOT_ALLOW_ALL_TOOLS',
    'SPECKIT_PYTHON_EXECUTABLE',
    'SPECKIT_INTEGRATION_COPILOT_EXTRA_ARGS',
    'SDD_CHECKPOINT_DIR'
)
$previous = @{}
foreach ($name in $envNames) {
    $previous[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
}
try {
    $env:SPECIFY_FEATURE_DIRECTORY = $Feature -replace '\\', '/'
    $env:SPECKIT_COPILOT_ALLOW_ALL_TOOLS = '0'
    $env:SPECKIT_PYTHON_EXECUTABLE = $python.Source
    $env:SPECKIT_INTEGRATION_COPILOT_EXTRA_ARGS = $agentArgs
    $env:SDD_CHECKPOINT_DIR = $checkpointDir
    & specify @argsList
    $exitCode = $LASTEXITCODE
} finally {
    foreach ($name in $envNames) {
        [Environment]::SetEnvironmentVariable($name, $previous[$name], 'Process')
    }
}
exit $exitCode
