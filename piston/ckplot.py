"""Matplotlib backend for the CodeKitab compiler: plt.show() prints each figure
as a PNG between marker characters, and the page turns it into an image."""
import atexit
import base64
import io
import sys

from matplotlib.backend_bases import FigureManagerBase
from matplotlib.backends.backend_agg import FigureCanvasAgg

FigureCanvas = FigureCanvasAgg
FigureManager = FigureManagerBase
_MAX_IMAGES = 6


def show(*args, **kwargs):
    import matplotlib.pyplot as plt

    for n, num in enumerate(plt.get_fignums()):
        fig = plt.figure(num)
        if n < _MAX_IMAGES:
            buf = io.BytesIO()
            fig.savefig(buf, format="png", dpi=80, bbox_inches="tight", facecolor="white")
            sys.stdout.flush()
            sys.stdout.write("\n\x1eCKIMG:" + base64.b64encode(buf.getvalue()).decode() + "\x1e\n")
            sys.stdout.flush()
    plt.close("all")


@atexit.register
def _show_leftovers():
    # Figures drawn without plt.show() are shown when the program ends.
    try:
        import matplotlib.pyplot as plt
        if plt.get_fignums():
            show()
    except Exception:
        pass
