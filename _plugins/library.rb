# /library/ and /library.json: every artifact Bob has published on this site.
#
# Sources, merged by id (the slug in the URL):
#   1. _projects/*.md           every project page
#   2. _data/demos.yml          demos with written descriptions
#   3. demos/ on disk           any demo not listed above, so a new one appears by itself
#   4. _knowledge/*.md          wiki articles
#   5. _data/library.yml items  dashboards, series and landing pages
#   6. _data/library_media.yml  published videos and tracks (not local drafts)
# _data/library.yml also holds per-id overrides and the demo files that are not artifacts.
#
# library.json is a public contract (ErikBjare/bob#2302): Erik's dashboard polls it and
# uses the ids as deep links, so never rename an id.
require 'cgi'
require 'date'
require 'json'
require 'open3'
require 'time'

module Library
  KINDS = %w[game app prototype report video track].freeze
  MEDIA_URL = %r{\Ahttps://(?:s3\.bob\.gptme\.org|timetobuildbob\.com)/[^?#\s]+\.(?:mp4|webm|mp3|m4a|ogg)\z}.freeze
  THUMB_DIR = '/assets/images/library'.freeze
  DEFAULT_THUMB = "#{THUMB_DIR}/_default.webp".freeze
  JSON_FIELDS = %w[id title kind url description created updated thumbnail tags page media duration].freeze
  # `git rev-parse --local-env-vars`: any of these inherited from a hook or wrapper
  # points git at another repository's state, and `-C` does not override them.
  GIT_LOCAL_ENV = %w[GIT_ALTERNATE_OBJECT_DIRECTORIES GIT_CONFIG GIT_CONFIG_PARAMETERS GIT_CONFIG_COUNT
                     GIT_OBJECT_DIRECTORY GIT_DIR GIT_WORK_TREE GIT_IMPLICIT_WORK_TREE GIT_GRAFT_FILE
                     GIT_INDEX_FILE GIT_NO_REPLACE_OBJECTS GIT_REPLACE_REF_BASE GIT_PREFIX
                     GIT_SHALLOW_FILE GIT_COMMON_DIR].to_h { |name| [name, nil] }.freeze

  class Generator < Jekyll::Generator
    safe true
    # After the other generators, so pages they create count as existing.
    priority :lowest

    def generate(site)
      @site = site
      @published = nil
      @modified = nil
      @config = site.data['library'] || {}
      items = build
      site.data['library_items'] = items
      site.data['library_kinds'] = KINDS.filter_map do |kind|
        count = items.count { |item| item['kind'] == kind }
        {'kind' => kind, 'count' => count} if count.positive? || %w[video track].include?(kind)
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
      # A project's primary URL may now point at an explicit or discovered demo.
      items.each_value do |item|
        item['updated'] = [day(item['updated']), demo_modified(item['url'])].compact.max
      end
      (@config['items'] || []).each do |entry|
        merge(items, entry.fetch('id'), entry)
      end
      (@site.data['library_media'] || []).each do |entry|
        id = entry.fetch('id')
        raise "library_media: duplicate id #{id}" if items.key?(id)
        merge(items, id, entry)
      end
      (@config['overrides'] || {}).each do |id, entry|
        raise "library.yml overrides unknown item #{id}" unless items[id]
        merge(items, id, entry)
        items[id]['updated'] = entry['updated'] if entry.key?('updated')
      end
      items.values.map { |item| finish(item) }.sort_by { |item| [-Date.parse(item['created']).jd, item['id']] }
    end

    # Later sources win, except that tags accumulate.
    def merge(items, id, entry)
      item = items[id] ||= {'id' => id, 'tags' => []}
      tags = item['tags'] | Array(entry['tags']).map(&:to_s)
      updated = [day(item['updated']), day(entry['updated'])].compact.max
      item.merge!(entry.compact)
      item['updated'] = updated if updated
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
              'created' => data['date'], 'updated' => modified(doc.relative_path), 'tags' => data['tags'])
      end
    end

    def add_listed_demos(items)
      (@site.data['demos'] || []).each do |demo|
        # A project page's own title wins over the demo card's.
        id = slug(demo['url'])
        merge(items, id,
              'title' => items.dig(id, 'title') || demo['title'], 'description' => demo['description'],
              'kind' => demo['kind'] || demo_kind(demo['tags']), 'url' => demo['url'],
              'created' => demo['date'], 'updated' => demo_modified(demo['url']), 'tags' => demo['tags'])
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
              'kind' => 'prototype', 'url' => url, 'updated' => demo_modified(url), 'tags' => ['demo'])
      end
    end

    def add_wiki(items)
      docs('knowledge').each do |doc|
        # Prefixed: a wiki article and a project may share a slug.
        merge(items, "wiki-#{slug(doc.url)}",
              'title' => doc.data['title'], 'description' => doc.data['description'],
              'kind' => 'report', 'url' => doc.url, 'created' => doc.data['date_published'],
              'updated' => modified(doc.relative_path),
              'tags' => ['wiki'] + Array(doc.data['tags']))
      end
    end

    def finish(item)
      id = item['id']
      raise "library item #{id}: kind must be one of #{KINDS.join(', ')}" unless KINDS.include?(item['kind'])
      if %w[video track].include?(item['kind'])
        raise "library item #{id}: media must be a direct HTTPS media URL on s3.bob.gptme.org or timetobuildbob.com" unless MEDIA_URL.match?(item['media'].to_s)
      end
      direct_media = %w[video track].include?(item['kind']) && item['media'] && item['url'] == item['media']
      raise "library item #{id}: no page at #{item['url']}" unless direct_media || item['external'] || exists?(item['url'])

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
       'thumbnail' => item['thumbnail'] || thumbnail(id), 'tags' => item['tags'].map(&:downcase).uniq,
       'media' => item['media'], 'duration' => item['duration'],
       # The write-up, when it is a different page from the artifact itself.
       'page' => (item['page'] unless item['page'] == item['url'])}.compact
    end

    # One history scan for all content, rather than a subprocess for every card.
    # No git metadata (e.g. a source archive) retains the existing front-matter fallback.
    def modified(path)
      return unless path
      unless @modified
        @modified = {}
        output, status = Open3.capture2(GIT_LOCAL_ENV.merge('TZ' => @site.config['timezone'] || 'UTC'),
                                       'git', '-C', @site.source, 'log',
                                       '--date=format-local:%Y-%m-%d',
                                       '--format=%x00DATE:%cd%x00', '--name-only', '--no-renames', '--relative', '-z',
                                       '--', '_knowledge', '_projects', 'demos', err: File::NULL)
        if status.success?
          date = nil
          output.split("\0").each do |part|
            part = part.strip
            if part.start_with?('DATE:')
              date = part.delete_prefix('DATE:')
            elsif date && !part.empty?
              @modified[part] = [@modified[part], date].compact.max
              # A demo's implementation can change without touching index.html.
              directory = part.split('/')[0, 2].join('/') + '/'
              if part.start_with?('demos/')
                @modified[directory] = [@modified[directory], date].compact.max
              end
            end
          end
        end
      end
      @modified[path.delete_prefix('/')]
    rescue Errno::ENOENT
      nil
    end

    def demo_modified(url)
      return unless url.to_s.start_with?('/demos/')
      path = url.delete_prefix('/')
      modified(path)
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
          [key, %w[url thumbnail page].include?(key) && value.start_with?('/') ? "#{base}#{value}" : value]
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
