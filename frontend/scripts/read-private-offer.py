"""Extract the rendered offer section, excluding inert page data."""
import json
import sys
from html.parser import HTMLParser


class OfferSection(HTMLParser):
    def __init__(self):
        super().__init__()
        self.sections = 0
        self.depth = 0
        self.text = []
        self.buttons = []
        self.links = []

    def handle_starttag(self, tag, pairs):
        attrs = dict(pairs)
        if tag == "section":
            if attrs.get("aria-label") == "Private kit offer":
                self.sections += 1
                self.depth += 1
            elif self.depth:
                self.depth += 1
        if not self.depth:
            return
        if len(attrs) != len(pairs) or any(k.startswith("on") for k in attrs):
            raise ValueError("ambiguous or executable offer markup")
        if tag in {"script", "style", "template", "form", "input", "iframe", "object",
                   "embed", "select", "textarea"} or "hidden" in attrs or "inert" in attrs:
            raise ValueError("unexpected offer markup")
        if tag == "button":
            if attrs.get("type") != "button" or "disabled" not in attrs or "formaction" in attrs:
                raise ValueError("unsafe server-rendered button")
            self.buttons.append([])
        if tag == "a":
            self.links.append(attrs.get("href"))

    def handle_endtag(self, tag):
        if self.depth and tag == "section":
            self.depth -= 1
        if self.depth and tag == "button" and self.buttons and isinstance(self.buttons[-1], list):
            self.buttons[-1] = "".join(self.buttons[-1]).strip()

    def handle_data(self, data):
        if self.depth:
            self.text.append(data)
            if self.buttons and isinstance(self.buttons[-1], list):
                self.buttons[-1].append(data)


parser = OfferSection()
parser.feed(sys.stdin.read())
parser.close()
if parser.sections != 1 or parser.depth:
    raise ValueError("missing or ambiguous offer section")
print(json.dumps([" ".join(" ".join(parser.text).split()), parser.buttons, parser.links]))
