#!/bin/bash
# Adds data science libraries to Piston's Python 3.12 runtime (once per volume),
# plus the chart backend that shows plt.show() output in the compiler.
set -u
P=/piston/packages/python/3.12.0
PY=$P/bin/python3.12
MARK=$P/.ck-libs-v1
# numpy, pandas and scipy already ship with Piston's Python; pin them so pip keeps them.
LIBS="numpy==1.26.1 pandas==2.1.2 scikit-learn==1.5.2 matplotlib==3.9.2 seaborn==0.13.2"

echo "waiting for the Python runtime..."
until [ -f "$P/.ppman-installed" ]; do sleep 10; done

if [ ! -f "$MARK" ]; then
  for i in 1 2 3 4 5 6; do
    echo "pip install (attempt $i): $LIBS"
    if "$PY" -m pip install --no-cache-dir --disable-pip-version-check --root-user-action=ignore $LIBS; then
      touch "$MARK"; break
    fi
    sleep 30
  done
fi

SP=$("$PY" -c 'import sysconfig; print(sysconfig.get_paths()["purelib"])')
cp /ck/ckplot.py /ck/sitecustomize.py "$SP/"
# Build matplotlib's font cache once; each run copies it to /tmp instead of rebuilding.
rm -rf "$SP/_ck_mplcache"; mkdir -p "$SP/_ck_mplcache"
MPLCONFIGDIR="$SP/_ck_mplcache" MPLBACKEND=Agg "$PY" -c 'import matplotlib.pyplot as plt; plt.figure(); print("matplotlib", plt.matplotlib.__version__)'
chmod -R a+rX "$SP"
"$PY" -c 'import sklearn, seaborn, pandas, numpy; print("libs ready:", sklearn.__version__, seaborn.__version__, pandas.__version__, numpy.__version__)'
exec sleep infinity
