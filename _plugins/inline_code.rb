# Titles, excerpts and descriptions come from front matter and are printed without Markdown, so a title
# like "The `workflow_call` Trap" showed raw backticks in headings, cards and link lists.
#   inline_code:     escape, then render `x` as <code>x</code> (for visible text)
#   strip_backticks: drop backticks (for <title>, meta tags and attributes, where HTML isn't allowed)
require "cgi"

module InlineCodeFilters
  # A code span: N backticks, content, the same N backticks (CommonMark). Shared with the pre-commit hook's copy.
  CODE_SPAN = /(`+)(?!`)(.+?)(?<!`)\1(?!`)/m

  def self.span_content(code)
    code = code.tr("\n", " ")
    code.length > 2 && code.start_with?(" ") && code.end_with?(" ") ? code[1..-2] : code
  end

  def inline_code(input)
    return input if input.nil?
    text = input.to_s
    return text unless text.include?("`")
    # Unescape first: callers often pass strip_html output, which keeps entities like &amp; encoded.
    # Code spans use N backticks on both sides (`x`, ``a`b``), per CommonMark; one space of padding is trimmed.
    # Render matched spans; drop any backtick left unpaired outside them (e.g. a span cut by truncatewords),
    # so this filter never emits a raw backtick.
    escaped = CGI.escapeHTML(CGI.unescapeHTML(text))
    out = +""
    pos = 0
    escaped.scan(CODE_SPAN) do
      m = Regexp.last_match
      out << escaped[pos...m.begin(0)].delete("`") << "<code>#{InlineCodeFilters.span_content(m[2])}</code>"
      pos = m.end(0)
    end
    out << escaped[pos..].to_s.delete("`")
  end

  # Drop span delimiters but keep what's inside (``a`b`` -> a`b); then drop any unpaired backtick.
  def strip_backticks(input)
    return input if input.nil?
    text = input.to_s
    out = +""
    pos = 0
    text.scan(CODE_SPAN) do
      m = Regexp.last_match
      out << text[pos...m.begin(0)].delete("`") << InlineCodeFilters.span_content(m[2])
      pos = m.end(0)
    end
    out << text[pos..].to_s.delete("`")
  end
end

Liquid::Template.register_filter(InlineCodeFilters)
