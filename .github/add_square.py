"""Add one square to quilt.js. The pattern comes from the ISSUE_BODY environment variable."""
import os
import re
import sys

ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
LIMIT = 600


def valid(code):
    if not re.fullmatch(r"5(?:[A-Za-z0-9_-]{4}){1,144}(?:\.[B-M]+)?", code):
        return False
    code, _, beats = code[1:].partition(".")
    if beats and len(beats) * 4 != len(code):
        return False
    values = [sum(ALPHABET.index(code[i + k]) * 64 ** (3 - k) for k in range(4)) for i in range(0, len(code), 4)]
    strokes = [v for v in values if v < 10000000]
    letters = [v for v in values if 10000000 <= v < 11000000]
    return (bool(strokes or letters) and max(values) <= 11000003 and all(v < 10000256 for v in letters)
            and all(v // 1572864 < 3 and v // 49152 % 32 < 22 for v in strokes))


def main(path="quilt.js"):
    code = os.environ.get("ISSUE_BODY", "").strip()
    if not valid(code):
        sys.exit("That is not a Woven pattern, so nothing was added.")
    with open(path, encoding="utf-8") as f:
        squares = re.findall(r'"([A-Za-z0-9_.-]+)"', f.read())
    if code in squares:
        print("This square is already in the quilt.")
        return
    if len(squares) >= LIMIT:
        sys.exit("The quilt is full.")
    squares.append(code)
    with open(path, "w", encoding="utf-8") as f:
        f.write("window.QUILT = [\n" + "".join(f'  "{c}",\n' for c in squares) + "];\n")
    print("Square added.")


if __name__ == "__main__":
    main(*sys.argv[1:])
