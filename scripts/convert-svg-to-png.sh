#!/bin/bash

# 创建输出目录
mkdir -p images/png

# 定义要转换的SVG文件列表
SVG_FILES=("home.svg" "home-active.svg" "recommend.svg" "recommend-active.svg" \
           "record.svg" "record-active.svg" "knowledge.svg" "knowledge-active.svg" \
           "profile.svg" "profile-active.svg")

# 检查rsvg-convert是否已安装
if ! command -v rsvg-convert &> /dev/null
then
    echo "错误: 未找到rsvg-convert工具，请先安装librsvg"
    echo "安装命令: brew install librsvg"
    exit 1
fi

# 批量转换SVG为PNG
for svg in "${SVG_FILES[@]}"
do
    echo "正在转换: $svg"
    rsvg-convert -w 100 -h 100 -o "images/png/${svg%.svg}.png" "images/$svg"
    if [ $? -eq 0 ]; then
        echo "转换成功: images/png/${svg%.svg}.png"
    else
        echo "转换失败: $svg"
    fi

done

# 检查是否有转换后的PNG文件
if [ $(ls -1 images/png/*.png 2>/dev/null | wc -l) -eq 0 ]; then
    echo "警告: 未生成任何PNG文件，请检查SVG文件是否存在"
else
    echo "所有SVG文件转换完成!"
fi