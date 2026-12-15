# Runs at every Python start in the CodeKitab compiler sandbox.
import os

os.environ.setdefault("MPLBACKEND", "module://ckplot")  # plt.show() -> image in the output
for _k in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS", "NUMEXPR_NUM_THREADS"):
    os.environ.setdefault(_k, "1")  # one thread per run, so one student can't take every core

_src = os.path.join(os.path.dirname(os.path.abspath(__file__)), "_ck_mplcache")
if "MPLCONFIGDIR" not in os.environ and os.path.isdir(_src):
    _dst = "/tmp/ck-mpl"
    try:
        if not os.path.isdir(_dst):
            import shutil
            shutil.copytree(_src, _dst)
        os.environ["MPLCONFIGDIR"] = _dst
    except Exception:
        pass
