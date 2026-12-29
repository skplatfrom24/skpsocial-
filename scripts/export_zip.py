import os
import sys
import zipfile

EXCLUDE_DIRS = {'node_modules', 'dist', '.git', '.aistudio', '__pycache__'}
EXCLUDE_FILES = {'.env', '.env.local', '.env.production'}

def build_zip(root_dir: str, out_path: str) -> None:
    with zipfile.ZipFile(out_path, 'w', zipfile.ZIP_DEFLATED) as zf:
        for dirpath, dirnames, filenames in os.walk(root_dir):
            dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIRS]
            for name in filenames:
                if name in EXCLUDE_FILES or name.endswith('.zip'):
                    continue
                full = os.path.join(dirpath, name)
                rel = os.path.relpath(full, root_dir)
                zf.write(full, rel)

if __name__ == '__main__':
    root = os.getcwd()
    if len(sys.argv) >= 2 and sys.argv[1] == '--stdout':
        import io
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as zf:
            for dirpath, dirnames, filenames in os.walk(root):
                dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIRS]
                for name in filenames:
                    if name in EXCLUDE_FILES or name.endswith('.zip'):
                        continue
                    full = os.path.join(dirpath, name)
                    rel = os.path.relpath(full, root)
                    zf.write(full, rel)
        sys.stdout.buffer.write(buf.getvalue())
    else:
        target = os.path.join(root, 'skp-project.zip')
        build_zip(root, target)
        size_kb = os.path.getsize(target) // 1024
        print(f'Created {target} ({size_kb} KB)')
