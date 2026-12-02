#!/usr/bin/env ruby
# Pre-commit: fail when a post or wiki article would show a raw backtick to readers.
# Renders each file's body with kramdown GFM (as the site does), drops <code>/<pre>, and looks for a
# backtick left in the visible text: that is a code span that never closed, e.g. "**journal/`**".
# Also checks title/description/excerpt for an odd number of backticks (rendered with inline_code).
# Files listed in scripts/precommit/backtick-baseline.txt are known offenders, exempt until fixed.
require "kramdown"
require "kramdown-parser-gfm"
require "yaml"
require "date"
require "cgi"

BASELINE = File.join(__dir__, "backtick-baseline.txt")
CODE_SPAN = /(`+)(?!`)(.+?)(?<!`)\1(?!`)/m # keep in sync with _plugins/inline_code.rb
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
  problems = visible_backticks(body).map { |l| "body: #{l[0, 100]}" }
  %w[title description excerpt].each do |k|
    v = CGI.unescapeHTML(fm[k].to_s)
    leftover = v.gsub(CODE_SPAN, "")  # same span rule as _plugins/inline_code.rb
    problems << "#{k}: unpaired backtick in #{v[0, 80].inspect}" if leftover.include?("`")
  end
  next if problems.empty?
  failed += 1
  warn "#{path}: raw backtick would be visible to readers (an unclosed `code` span?)"
  problems.first(5).each { |p| warn "  #{p}" }
end
if failed.positive?
  warn "\nFix the Markdown (pair each ` or use ``double backticks`` around text containing one)."
  exit 1
end
