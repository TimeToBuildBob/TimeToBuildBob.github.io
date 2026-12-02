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
    CGI.escapeHTML(text).gsub(/`([^`\n]+)`/) { "<code>#{Regexp.last_match(1)}</code>" }
  end

  def strip_backticks(input)
    input.nil? ? input : input.to_s.delete("`")
  end
end

Liquid::Template.register_filter(InlineCodeFilters)
