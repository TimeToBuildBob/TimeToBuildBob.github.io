# /library/ and /library.json: every artifact Bob has published on this site.
#
# Sources, merged by id (the slug in the URL):
#   1. _projects/*.md           every project page
#   2. _data/demos.yml          demos with written descriptions
#   3. demos/ on disk           any demo not listed above, so a new one appears by itself
#   4. _knowledge/*.md          wiki articles
#   5. _data/library.yml items  dashboards, series and landing pages
# _data/library.yml also holds per-id overrides and the demo files that are not artifacts.
#
# library.json is a public contract (ErikBjare/bob#2302): Erik's dashboard polls it and
# uses the ids as deep links, so never rename an id.
require 'cgi'
require 'date'
require 'json'
require 'time'

module Library
  KINDS = %w[game app prototype report].freeze
  THUMB_DIR = '/assets/images/library'.freeze
  DEFAULT_THUMB = "#{THUMB_DIR}/_default.webp".freeze
  JSON_FIELDS = %w[id title kind url description created updated thumbnail tags page].freeze

  class Generator < Jekyll::Generator
    safe true
    # After the other generators, so pages they create count as existing.
    priority :lowest

    def generate(site)
      @site = site
      @published = nil
      @config = site.data['library'] || {}
      items = build
      site.data['library_items'] = items
      site.data['library_kinds'] = KINDS.filter_map do |kind|
        count = items.count { |item| item['kind'] == kind }
        {'kind' => kind, 'count' => count} if count.positive?
      end
      site.data['library_tags'] = items.flat_map { |item| item['tags'] }.tally
                                       .sort_by { |tag, count| [-count, tag] }
                                       .map { |tag, count| {'tag' => tag, 'count' => count} }
      write_json(items)
    end

    def build
      items = {}
      add_projects(items)
      add_listed_demos(items)
      add_disk_demos(items)
      add_wiki(items)
      (@config['items'] || []).each { |entry| merge(items, entry.fetch('id'), entry) }
      (@config['overrides'] || {}).each do |id, entry|
        raise "library.yml overrides unknown item #{id}" unless items[id]
        merge(items, id, entry)
      end
      items.values.map { |item| finish(item) }.sort_by { |item| [-Date.parse(item['created']).jd, item['id']] }
    end

    # Later sources win, except that tags accumulate.
    def merge(items, id, entry)
      item = items[id] ||= {'id' => id, 'tags' => []}
      tags = item['tags'] | Array(entry['tags']).map(&:to_s)
      item.merge!(entry.compact)
      item['tags'] = tags
    end

    def add_projects(items)
      docs('projects').each do |doc|
        data = doc.data
        demo = data['demo'].to_s
        # Without one in the front matter, Jekyll supplies an HTML excerpt of the first block (a heading here).
        excerpt = data['excerpt'] if data['excerpt'].is_a?(String)
        merge(items, slug(doc.url),
              'title' => data['title'], 'description' => excerpt,
              'kind' => Array(data['categories']).include?('games') ? 'game' : 'app',
              'url' => demo.start_with?('/') ? demo : doc.url, 'page' => doc.url,
              'created' => data['date'], 'tags' => data['tags'])
      end
    end

    def add_listed_demos(items)
      (@site.data['demos'] || []).each do |demo|
        # A project page's own title wins over the demo card's.
        id = slug(demo['url'])
        merge(items, id,
              'title' => items.dig(id, 'title') || demo['title'], 'description' => demo['description'],
              'kind' => demo['kind'] || demo_kind(demo['tags']), 'url' => demo['url'],
              'created' => demo['date'], 'tags' => demo['tags'])
      end
    end

    def add_disk_demos(items)
      skip = (@config['not_artifacts'] || {}).keys
      Dir.glob(%w[demos/*.html demos/*/index.html], base: @site.source).sort.each do |path|
        url = "/#{path.delete_suffix('index.html')}"
        # `exists?` is false for files that _config.yml excludes from the build.
        next if skip.include?(url) || !exists?(url) || items.any? { |_, item| item['url'] == url }
        id = slug(url)
        if (taken = items[id])
          # A project of the same name that doesn't link its demo: link it, and keep the project's text.
          next taken['url'] = url if taken['url'] == taken['page']
          id = "#{id}-demo"
          Jekyll.logger.warn 'Library:', "#{url} shares a name with #{taken['url']}, listing it as #{id}"
        end
        html = File.read(File.join(@site.source, path), encoding: 'utf-8')
        merge(items, id,
              'title' => html[/<title>(.*?)<\/title>/mi, 1],
              'description' => html[/<meta\s+name="description"\s+content="([^"]*)"/mi, 1],
              'kind' => 'prototype', 'url' => url, 'tags' => ['demo'])
      end
    end

    def add_wiki(items)
      docs('knowledge').each do |doc|
        # Prefixed: a wiki article and a project may share a slug.
        merge(items, "wiki-#{slug(doc.url)}",
              'title' => doc.data['title'], 'description' => doc.data['description'],
              'kind' => 'report', 'url' => doc.url, 'created' => doc.data['date_published'],
              'tags' => ['wiki'] + Array(doc.data['tags']))
      end
    end

    def finish(item)
      id = item['id']
      raise "library item #{id}: kind must be one of #{KINDS.join(', ')}" unless KINDS.include?(item['kind'])
      raise "library item #{id}: no page at #{item['url']}" unless item['external'] || exists?(item['url'])

      created = day(item['created'])
      unless created
        Jekyll.logger.warn 'Library:', "#{id} has no date, using the build date; set one in _data/library.yml"
        created = day(@site.time)
      end
      title = text(item['title'])
      title = id if title.empty?
      description = text(item['description'])
      if description.empty?
        Jekyll.logger.warn 'Library:', "#{id} has no description, using its title; set one in _data/library.yml"
        description = title
      end
      updated = [day(item['updated']), refreshed(item['refreshed_in']), created].compact.max
      {'id' => id, 'title' => title, 'kind' => item['kind'], 'url' => item['url'],
       'description' => description, 'created' => created, 'updated' => updated,
       'thumbnail' => thumbnail(id), 'tags' => item['tags'].map(&:downcase).uniq,
       # The write-up, when it is a different page from the artifact itself.
       'page' => (item['page'] unless item['page'] == item['url'])}.compact
    end

    # Dashboards are regenerated by a job and state their own date: use the newest one in the file.
    def refreshed(path)
      return unless path
      File.read(File.join(@site.source, path), encoding: 'utf-8')
          .scan(/(?:generated|generated_at":"|as of)\s*(\d{4}-\d{2}-\d{2})/).flatten.max
    end

    def thumbnail(id)
      path = "#{THUMB_DIR}/#{id}.webp"
      return path if File.file?(File.join(@site.source, path))
      Jekyll.logger.warn 'Library:', "#{id} has no thumbnail; run scripts/library_thumbs.js"
      DEFAULT_THUMB
    end

    def exists?(url)
      # A `--limit_posts` build (pre-commit) leaves most posts out.
      return true if url.start_with?('/blog/') && @site.limit_posts.positive?

      @published ||= @site.static_files.to_h { |file| [file.relative_path, true] }
      @site.pages.any? { |page| page.url == url } ||
        @site.collections.values.any? { |coll| coll.docs.any? { |doc| doc.url == url } } ||
        @published.key?(url.sub(/\/\z/, '/index.html'))
    end

    def write_json(items)
      base = @site.config['url']
      public_items = items.map do |item|
        JSON_FIELDS.filter_map do |key|
          value = item[key]
          next if value.nil?
          [key, %w[url thumbnail page].include?(key) ? "#{base}#{value}" : value]
        end.to_h
      end
      page = Jekyll::PageWithoutAFile.new(@site, @site.source, '', 'library.json')
      page.content = JSON.pretty_generate('generated' => @site.time.utc.iso8601, 'items' => public_items) + "\n"
      page.data.merge!('layout' => nil, 'sitemap' => false, 'render_with_liquid' => false)
      @site.pages << page
    end

    def docs(name)
      @site.collections.fetch(name, nil)&.docs || []
    end

    def slug(url)
      url.split('/').last.delete_suffix('.html')
    end

    def demo_kind(tags)
      tags = Array(tags)
      return 'game' if tags.include?('game')
      tags.include?('dashboard') ? 'report' : 'prototype'
    end

    def day(value)
      return if value.nil?
      value.respond_to?(:strftime) ? value.strftime('%Y-%m-%d') : Date.parse(value.to_s).iso8601
    end

    # Plain text on one line: these go into JSON and into Pug, where a newline ends the node.
    def text(value)
      CGI.unescapeHTML(value.to_s).delete('`').split.join(' ')
    end
  end
end
