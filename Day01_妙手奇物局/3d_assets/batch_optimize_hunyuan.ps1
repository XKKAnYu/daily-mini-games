# 一键批量精修+减面优化腾讯混元 3D 3.6 下载的 12 件高模 .glb
$ErrorActionPreference = "Stop"
$Blender = "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
$BaseDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$InDir   = Join-Path $BaseDir "hunyuan_downloads"
$OutDir  = Join-Path $BaseDir "hunyuan_optimized"
$PyOpt   = Join-Path $BaseDir "optimize_hunyuan_glb.py"

if (-not (Test-Path $Blender)) {
    Write-Error "未找到 Blender 5.3: $Blender"
}

$Presets = @{
    "01_ginger_cat"        = @{ h = 0.25;  faces = 6500; tex = 768;  sp = "none" }
    "02_copper_kettle"     = @{ h = 0.29;  faces = 5500; tex = 768;  sp = "none" }
    "03_brass_mirror"      = @{ h = 0.68;  faces = 6500; tex = 768;  sp = "mirror" }
    "04_edison_lamp"       = @{ h = 0.29;  faces = 5500; tex = 512;  sp = "edison_lamp" }
    "05_copper_coil_gen"   = @{ h = 0.23;  faces = 6000; tex = 768;  sp = "none" }
    "06_vintage_magnifier" = @{ h = 0.54;  faces = 5500; tex = 768;  sp = "magnifier" }
    "07_linen_sofa"        = @{ h = 0.94;  faces = 7500; tex = 1024; sp = "none" }
    "08_goldfish"          = @{ h = 0.13;  faces = 4500; tex = 512;  sp = "none" }
    "09_vintage_storybook" = @{ h = 0.075; faces = 4500; tex = 512;  sp = "none" }
    "10_retro_scooter"     = @{ h = 0.90;  faces = 5500; tex = 768;  sp = "none" }
    "11_vintage_speaker"   = @{ h = 0.34;  faces = 6000; tex = 768;  sp = "none" }
    "12_rubber_duck"       = @{ h = 0.44;  faces = 4500; tex = 512;  sp = "none" }
}

$files = Get-ChildItem -Path $InDir -Filter "*.glb" | Sort-Object Name
if ($files.Count -eq 0) {
    Write-Host "hunyuan_downloads 目录里还没有 .glb 文件：$InDir" -ForegroundColor Yellow
    exit 0
}

foreach ($f in $files) {
    $stem = [System.IO.Path]::GetFileNameWithoutExtension($f.Name)
    $cfg = if ($Presets.ContainsKey($stem)) { $Presets[$stem] } else { @{ h = 0.30; faces = 5500; tex = 768; sp = "none" } }
    $outPath = Join-Path $OutDir ($stem + "_web.glb")
    if ((Test-Path $outPath) -and ((Get-Item $outPath).Length -gt 50000)) {
        Write-Host ">>> 跳过已优化 $($f.Name)" -ForegroundColor DarkGray
        continue
    }
    Write-Host ">>> 正在精修优化 $($f.Name) (h=$($cfg.h)m, faces=$($cfg.faces), tex=$($cfg.tex), mode=$($cfg.sp))..." -ForegroundColor Cyan
    $prevPref = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    & $Blender --background --python $PyOpt -- --input $f.FullName --output $outPath --faces $cfg.faces --tex-size $cfg.tex --target-height $cfg.h --special $cfg.sp 2>&1 | Select-String -Pattern '^\[OK\]|^  \[|Error|Traceback'
    $rc = $LASTEXITCODE
    $ErrorActionPreference = $prevPref
    if ($rc -ne 0) { throw "Blender failed on $($f.Name) with exit code $rc" }
}
Write-Host "`n全部优化完成！输出目录：$OutDir" -ForegroundColor Green
Get-ChildItem $OutDir -Filter "*_web.glb" | Sort-Object Name | Format-Table -AutoSize Name, @{N='KB';E={[math]::Round($_.Length/1KB,1)}}
