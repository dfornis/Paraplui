"""A mistake that the person can do something about."""


class Problem(ValueError):
    """The text is in English with {0} for what varies, so the interface can show it in another language."""

    def __init__(self, text, *values):
        self.text, self.values = text, [str(v) for v in values]
        super().__init__(_fill(text, self.values))


def _fill(text, values):
    for i, value in enumerate(values):
        text = text.replace("{%d}" % i, value)
    return text
