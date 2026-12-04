#!/usr/bin/env ruby
# Pre-commit: fail when a post or wiki article would show a raw backtick to readers.
# Renders each file's body with kramdown GFM (as the site does), drops <code>/<pre>, and looks for a
# backtick left in the visible text: that is a code span that never closed, e.g. "**journal/`**".
# Also checks title/description/excerpt for an odd number of backticks (rendered with inline_code).
# Files listed in scripts/precommit/backtick-baseline.txt are known offenders, exempt until fixed.
#
# It also refuses `{{` inside code. Liquid runs before Markdown, so a `{{ ... }}` in a code span or
# fence is evaluated and usually renders as empty (e.g. `${{ github.sha }}` published as `$`).
# Only a `{% raw %}...{% endraw %}` block protects it; `{% highlight %}` does not (Liquid renders
# the tag's body too). Prose tags such as `{% post_url ... %}` are fine and are not flagged.
require "kramdown"
require "kramdown-parser-gfm"
require "yaml"
require "date"
require "cgi"

BASELINE = File.join(__dir__, "backtick-baseline.txt")
CODE_SPAN = /(`+)(?!`)(.+?)(?<!`)\1(?!`)/m # keep in sync with _plugins/inline_code.rb
RAW_BLOCK = /\{%-?\s*raw\s*-?%\}.*?\{%-?\s*endraw\s*-?%\}/m
HIGHLIGHT_BLOCK = /\{%-?\s*highlight\b.*?\{%-?\s*endhighlight\s*-?%\}/m
FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})/
known = File.exist?(BASELINE) ? File.readlines(BASELINE, chomp: true).reject { |l| l.empty? || l.start_with?("#") } : []

def visible_backticks(body)
  # Liquid runs before kramdown on the site: {% highlight %} blocks become code and {% raw %} is literal source,
  # so drop both before rendering (the hook itself doesn't run Liquid).
  body = body.gsub(/\{%-?\s*highlight\b.*?\{%-?\s*endhighlight\s*-?%\}/m, "")
             .gsub(/\{%-?\s*raw\s*-?%\}.*?\{%-?\s*endraw\s*-?%\}/m, "")
  html = Kramdown::Document.new(body, input: "GFM", hard_wrap: false).to_html
  # Same elements the rendered-site audit skips: code, and raw-text elements whose content is never shown as text.
  %w[pre code script style textarea kbd samp].each { |tag| html = html.gsub(%r{<#{tag}\b.*?</#{tag}>}mi, "") }
  text = CGI.unescapeHTML(html.gsub(/<[^>]+>/, " "))
  text.each_line.map(&:strip).select { |l| l.include?("`") }
end

# Replace every non-newline character in +re+'s matches with a space, keeping offsets
# identical to the original text so reported line numbers stay correct.
def blank_region(text, re)
  text.gsub(re) { |m| m.gsub(/[^\n]/, " ") }
end

def blank_ranges(text, ranges)
  chars = text.dup
  ranges.each do |from, to|
    (from...to).each { |i| chars[i] = " " unless chars[i] == "\n" }
  end
  chars
end

# `{{` inside a code span, fenced block, or {% highlight %} block would be evaluated by
# Liquid before Markdown sees it. Only {% raw %} protects it.
def liquid_in_code(body, line_offset = 0)
  masked = blank_region(body, RAW_BLOCK)
  problems = []
  seen_lines = {}

  check = lambda do |text, offset|
    text.to_enum(:scan, /\{\{/).each do
      pos = offset + Regexp.last_match.begin(0)
      line = masked[0...pos].count("\n") + 1 + line_offset
      next if seen_lines[line]
      seen_lines[line] = true
      snippet = masked[pos, 60].to_s.lines.first.to_s.strip
      problems << "line #{line}: `{{` in code would be rendered by Liquid (wrap it in {% raw %}): #{snippet.inspect}"
    end
  end

  # 1. {% highlight %} blocks are Liquid blocks whose body is rendered, not protected.
  highlight_ranges = []
  masked.to_enum(:scan, HIGHLIGHT_BLOCK).each do
    m = Regexp.last_match
    check.call(m[0], m.begin(0))
    highlight_ranges << [m.begin(0), m.end(0)]
  end
  masked = blank_ranges(masked, highlight_ranges)

  # 2. Fenced code blocks (``` or ~~~).
  fence_ranges = []
  offset = 0
  fence = nil
  masked.each_line do |line|
    if fence
      # kramdown closes a fence on any run of >=3 of the same character, even when
      # the opening run was longer (unlike CommonMark). Match the renderer, not the spec.
      if line =~ /^ {0,3}#{Regexp.escape(fence[:char])}{3,}\s*$/
        fence_ranges << [fence[:start], offset + line.length]
        fence = nil
      end
    elsif (m = FENCE_OPEN.match(line))
      fence = { char: m[1][0], len: m[1].length, start: offset }
    end
    offset += line.length
  end
  if fence # unclosed fence: everything after it is code
    fence_ranges << [fence[:start], masked.length]
  end
  fence_ranges.each { |from, to| check.call(masked[from...to], from) }
  masked = blank_ranges(masked, fence_ranges)

  # 3. Inline code spans (may wrap across lines).
  pos = 0
  while (m = CODE_SPAN.match(masked, pos))
    check.call(m[0], m.begin(0))
    pos = m.end(0)
  end

  problems
end

failed = 0
ARGV.each do |path|
  next if known.include?(path)
  raw = File.read(path, encoding: "utf-8")
  fm = {}
  body = raw
  if raw.start_with?("---")
    _, front, body = raw.split(/^---\s*$/, 3)
    fm = (YAML.safe_load(front.to_s, permitted_classes: [Date, Time]) || {}) rescue {}
    body ||= ""
  end
  # Report line numbers against the whole file, not the body after front matter.
  line_offset = raw[0...(raw.length - body.length)].count("\n")
  problems = visible_backticks(body).map { |l| "body: #{l[0, 100]}" }
  problems += liquid_in_code(body, line_offset)
  %w[title description excerpt].each do |k|
    v = CGI.unescapeHTML(fm[k].to_s)
    leftover = v.gsub(CODE_SPAN, "")  # same span rule as _plugins/inline_code.rb
    problems << "#{k}: unpaired backtick in #{v[0, 80].inspect}" if leftover.include?("`")
  end
  next if problems.empty?
  failed += 1
  warn "#{path}: content would render wrong for readers"
  problems.first(5).each { |p| warn "  #{p}" }
end
if failed.positive?
  warn "\nFix the Markdown (pair each ` or use ``double backticks`` around text containing one;" \
       " wrap code containing `{{` in {% raw %}...{% endraw %})."
  exit 1
end
