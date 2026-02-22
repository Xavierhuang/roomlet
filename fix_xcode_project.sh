#!/bin/bash

echo "⚠️  This will modify your Xcode project file."
echo "Make sure to backup Roomlet.xcodeproj first!"
echo ""
read -p "Continue? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    exit 1
fi

# Backup
cp Roomlet.xcodeproj/project.pbxproj Roomlet.xcodeproj/project.pbxproj.backup

# Remove all node_modules related resource entries
python3 << 'PYTHON'
import re

with open('Roomlet.xcodeproj/project.pbxproj', 'r') as f:
    content = f.read()

# Remove PBXBuildFile entries for .js, .mjs, .json files in Resources
# Pattern: <ID> /* filename.js in Resources */ = {isa = PBXBuildFile; ... };
pattern = r'[A-F0-9]{24} /\* [^/]+\.(js|mjs|json) in Resources \*/ = \{isa = PBXBuildFile[^}]*\};?\n'
content = re.sub(pattern, '', content)

# Remove PBXFileReference entries for node_modules files
# This is more complex, so we'll be conservative
pattern2 = r'[A-F0-9]{24} /\* [^/]+\.(js|mjs|json) \*/ = \{isa = PBXFileReference[^}]*path = "[^"]*node_modules[^"]*"[^}]*\};?\n'
content = re.sub(pattern2, '', content)

with open('Roomlet.xcodeproj/project.pbxproj', 'w') as f:
    f.write(content)

print("✅ Removed node_modules references")
PYTHON

echo "✅ Done! Now clean and rebuild in Xcode."
