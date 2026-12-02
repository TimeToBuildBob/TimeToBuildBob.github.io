# Titles, excerpts and descriptions come from front matter and are printed without Markdown, so a title
# like "The `workflow_call` Trap" showed raw backticks in headings, cards and link lists.
#   inline_code:     escape, then render `x` as <code>x</code> (for visible text)
#   strip_backticks: drop backticks (for <title>, meta tags and attributes, where HTML isn't allowed)
require "cgi"

module InlineCodeFilters
  def inline_code(input)
    return input if input.nil?
    text = input.to_s
    return text unless text.include?("`")
    # Unescape first: callers often pass strip_html output, which keeps entities like &amp; encoded.
    # Code spans use N backticks on both sides (`x`, ``a`b``), per CommonMark; one space of padding is trimmed.
    CGI.escapeHTML(CGI.unescapeHTML(text)).gsub(/(`+)(?!`)(.+?)(?<!`)\1(?!`)/) do
      code = Regexp.last_match(2)
      code = code[1..-2] if code.length > 2 && code.start_with?(" ") && code.end_with?(" ")
      "<code>#{code}</code>"
    end
  end

  def strip_backticks(input)
    input.nil? ? input : input.to_s.delete("`")
  end
end

Liquid::Template.register_filter(InlineCodeFilters)
