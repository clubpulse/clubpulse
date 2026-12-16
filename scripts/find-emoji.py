import re,subprocess,sys
EM=re.compile('[\U0001F000-\U0001FAFF\u231A\u231B\u23E9-\u23F3\u26A0-\u26FF\u2705\u2708-\u270D\u2728\u274C\u274E\u2753-\u2757\u2764\u2B50\u2B55\u2615\u2600-\u2604\u260E\u2611\u261D\u2699\uFE0F]')
files=subprocess.check_output(['git','ls-files'],text=True).split('\n')
ext=('.ts','.tsx','.js','.jsx','.mjs','.json','.md','.mdx','.html','.sql','.css')
out={}
for f in files:
    if not f.endswith(ext) or f.startswith(('node_modules','content/academy','expo/node_modules')) or 'package-lock' in f: continue
    try: t=open(f,encoding='utf8').read()
    except Exception: continue
    m=EM.findall(t)
    if m: out[f]=''.join(sorted(set(m)))
for f,c in sorted(out.items()): print(f,c)
print(len(out),'files',file=sys.stderr)
