#!/bin/bash

# 删除images目录下的所有SVG文件
echo "正在删除images目录下的所有SVG文件..."
rm -f /Users/yihenghuang/Desktop/康禾/images/*.svg

# 检查是否删除成功
if [ $? -eq 0 ]; then
  echo "SVG文件删除成功！"
else
  echo "SVG文件删除失败，请检查权限。"
fi

# 提示用户更新图片配置
cat << EOF

请注意：
1. 已删除images目录下的所有SVG文件。
2. 请更新utils/imageConfig.js文件中的图片路径配置，将SVG文件的引用替换为对应的PNG文件或其他合适格式的图片。
3. 特别是以下几项需要更新：
   - food.apple.primary
   - food.chicken-breast.primary
   - food.salad.primary
EOF