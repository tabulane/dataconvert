param(
  [string]$DirName,
  [string]$Mode,
  [string]$Bg,
  [string]$Accent
)
Add-Type -AssemblyName System.Drawing

function Parse-Color($s) {
  $parts = $s.Split(',')
  return [System.Drawing.Color]::FromArgb(255, [int]$parts[0], [int]$parts[1], [int]$parts[2])
}

function RoundRect-Path($x, $y, $w, $h, $r) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

function New-Pen($color, $width) {
  $pen = New-Object System.Drawing.Pen $color, $width
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  return $pen
}

function Draw-Arrow($g, $x1, $y, $x2, $right, $color) {
  $brush = New-Object System.Drawing.SolidBrush $color
  $pen = New-Pen $color 34
  $g.DrawLine($pen, $x1, $y, $x2, $y)
  $pen.Dispose()
  if ($right) {
    $pts = [System.Drawing.PointF[]]@(
      (New-Object System.Drawing.PointF $x2, ($y - 52)),
      (New-Object System.Drawing.PointF ($x2 + 78), $y),
      (New-Object System.Drawing.PointF $x2, ($y + 52))
    )
  } else {
    $pts = [System.Drawing.PointF[]]@(
      (New-Object System.Drawing.PointF $x2, ($y - 52)),
      (New-Object System.Drawing.PointF ($x2 - 78), $y),
      (New-Object System.Drawing.PointF $x2, ($y + 52))
    )
  }
  $g.FillPolygon($brush, $pts)
  $brush.Dispose()
}

$root = Split-Path $PSScriptRoot -Parent
$dir = Join-Path $root $DirName
New-Item -ItemType Directory -Force -Path "$dir\images" | Out-Null

$white = [System.Drawing.Color]::White
$bgColor = Parse-Color $Bg
$accentColor = Parse-Color $Accent

$big = New-Object System.Drawing.Bitmap 512, 512
$g = [System.Drawing.Graphics]::FromImage($big)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([System.Drawing.Color]::Transparent)

$bgPath = RoundRect-Path 0 0 512 512 92
$bgBrush = New-Object System.Drawing.SolidBrush $bgColor
$g.FillPath($bgBrush, $bgPath)
$bgBrush.Dispose(); $bgPath.Dispose()

switch ($Mode) {
  'convert' {
    Draw-Arrow $g 130 168 340 $true $accentColor
    Draw-Arrow $g 382 344 172 $false $white
  }
  'table' {
    $pen = New-Pen $white 18
    $rectPath = RoundRect-Path 106 108 300 296 24
    $g.DrawPath($pen, $rectPath)
    $rectPath.Dispose()
    $brush = New-Object System.Drawing.SolidBrush $accentColor
    $g.FillRectangle($brush, 116, 118, 280, 84)
    $brush.Dispose()
    $g.DrawLine($pen, 206, 202, 206, 394)
    $g.DrawLine($pen, 306, 202, 306, 394)
    $g.DrawLine($pen, 116, 302, 396, 302)
    $pen.Dispose()
  }
  'key' {
    $pen = New-Pen $white 30
    $g.DrawEllipse($pen, 96, 176, 160, 160)
    $g.DrawLine($pen, 256, 256, 416, 256)
    $g.DrawLine($pen, 352, 256, 352, 326)
    $g.DrawLine($pen, 416, 256, 416, 342)
    $pen.Dispose()
    $brush = New-Object System.Drawing.SolidBrush $accentColor
    $g.FillEllipse($brush, 154, 234, 44, 44)
    $brush.Dispose()
  }
  'asterisk' {
    $pen = New-Pen $white 34
    $cx = 216; $cy = 256; $len = 118
    foreach ($deg in @(0, 60, 120)) {
      $rad = [Math]::PI * $deg / 180.0
      $dx = [Math]::Cos($rad) * $len
      $dy = [Math]::Sin($rad) * $len
      $g.DrawLine($pen, ($cx - $dx), ($cy - $dy), ($cx + $dx), ($cy + $dy))
    }
    $pen.Dispose()
    $brush = New-Object System.Drawing.SolidBrush $accentColor
    $g.FillEllipse($brush, 338, 302, 68, 68)
    $brush.Dispose()
  }
  'clock' {
    $pen = New-Pen $white 22
    $g.DrawEllipse($pen, 106, 106, 300, 300)
    $pen.Dispose()
    $tickPen = New-Pen $accentColor 10
    for ($i = 0; $i -lt 12; $i++) {
      $a = [Math]::PI * 2 * $i / 12.0
      $x1 = 256 + [Math]::Sin($a) * 118; $y1 = 256 - [Math]::Cos($a) * 118
      $x2 = 256 + [Math]::Sin($a) * 138; $y2 = 256 - [Math]::Cos($a) * 138
      $g.DrawLine($tickPen, $x1, $y1, $x2, $y2)
    }
    $tickPen.Dispose()
    $handPen = New-Pen $white 22
    $g.DrawLine($handPen, 256, 256, 198, 194)
    $g.DrawLine($handPen, 256, 256, 314, 206)
    $handPen.Dispose()
    $brush = New-Object System.Drawing.SolidBrush $accentColor
    $g.FillEllipse($brush, 240, 240, 32, 32)
    $brush.Dispose()
  }
  'ports' {
    $heights = @(120, 180, 240, 300)
    $brushW = New-Object System.Drawing.SolidBrush $white
    $brushA = New-Object System.Drawing.SolidBrush $accentColor
    for ($i = 0; $i -lt 4; $i++) {
      $x = 108 + $i * 86
      $h = $heights[$i]
      $b = if ($i -eq 3) { $brushA } else { $brushW }
      $g.FillRectangle($b, $x, (416 - $h), 52, $h)
    }
    $brushW.Dispose(); $brushA.Dispose()
  }
  'shield' {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddPolygon([System.Drawing.PointF[]]@(
      (New-Object System.Drawing.PointF 256, 84),
      (New-Object System.Drawing.PointF 400, 140),
      (New-Object System.Drawing.PointF 392, 300),
      (New-Object System.Drawing.PointF 256, 428),
      (New-Object System.Drawing.PointF 120, 300),
      (New-Object System.Drawing.PointF 112, 140)
    ))
    $brush = New-Object System.Drawing.SolidBrush $accentColor
    $g.FillPath($brush, $path)
    $brush.Dispose(); $path.Dispose()
    $pen = New-Pen $white 32
    $g.DrawLine($pen, 188, 258, 242, 316)
    $g.DrawLine($pen, 242, 316, 332, 202)
    $pen.Dispose()
  }
  'note' {
    $pen = New-Pen $white 18
    $docPath = RoundRect-Path 156 76 200 360 18
    $g.DrawPath($pen, $docPath)
    $docPath.Dispose()
    $brush = New-Object System.Drawing.SolidBrush $accentColor
    $fold = [System.Drawing.PointF[]]@(
      (New-Object System.Drawing.PointF 356, 76),
      (New-Object System.Drawing.PointF 356, 160),
      (New-Object System.Drawing.PointF 272, 76)
    )
    $g.FillPolygon($brush, $fold)
    $brush.Dispose()
    $linePen = New-Pen $white 18
    $accentPen = New-Pen $accentColor 18
    $g.DrawLine($accentPen, 196, 216, 316, 216)
    $g.DrawLine($linePen, 196, 282, 316, 282)
    $g.DrawLine($linePen, 196, 348, 282, 348)
    $linePen.Dispose(); $accentPen.Dispose(); $pen.Dispose()
  }
  'spark' {
    $pen = New-Pen $white 32
    $g.DrawLine($pen, 196, 150, 108, 256)
    $g.DrawLine($pen, 108, 256, 196, 362)
    $g.DrawLine($pen, 316, 150, 404, 256)
    $g.DrawLine($pen, 404, 256, 316, 362)
    $pen.Dispose()
    $apen = New-Pen $accentColor 32
    $g.DrawLine($apen, 292, 140, 220, 372)
    $apen.Dispose()
    $brush = New-Object System.Drawing.SolidBrush $accentColor
    $star = [System.Drawing.PointF[]]@(
      (New-Object System.Drawing.PointF 400, 60),
      (New-Object System.Drawing.PointF 416, 104),
      (New-Object System.Drawing.PointF 460, 120),
      (New-Object System.Drawing.PointF 416, 136),
      (New-Object System.Drawing.PointF 400, 180),
      (New-Object System.Drawing.PointF 384, 136),
      (New-Object System.Drawing.PointF 340, 120),
      (New-Object System.Drawing.PointF 384, 104)
    )
    $g.FillPolygon($brush, $star)
    $brush.Dispose()
  }
}

$g.Dispose()

$small = New-Object System.Drawing.Bitmap 128, 128
$g2 = [System.Drawing.Graphics]::FromImage($small)
$g2.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g2.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g2.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g2.Clear([System.Drawing.Color]::Transparent)
$g2.DrawImage($big, 0, 0, 128, 128)
$g2.Dispose(); $big.Dispose()
$small.Save("$dir\images\icon.png", [System.Drawing.Imaging.ImageFormat]::Png)
$small.Dispose()
Write-Output "icon v2 done: $DirName ($Mode)"
