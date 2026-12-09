# Build bounded topic archives once, rather than duplicating every document in
# every matching section of the tags/quality landing pages.
require 'digest'

module TopicArchives
  PAGE_SIZE = 40
  LARGE_TAG = 40
  INDEX_GROUPS = 25
  INDEX_ITEMS = 80

  class Generator < Jekyll::Generator
    safe true
    # Redirect and sitemap generators must see the pages we create.
    priority :high

    def generate(site)
      posts = site.posts.docs
      projects = site.collections.fetch('projects', nil)&.docs || []
      wiki = site.collections.fetch('knowledge', nil)&.docs || []
      tags = Hash.new { |hash, key| hash[key] = [] }
      (posts + projects + wiki).each do |doc|
        # Document#date invents site.time for undated collection documents.
        # Preserve only sourced publication dates for display and sorting.
        dated = posts.include?(doc) || doc.data.key?('date')
        doc.data['topic_date'] = dated && doc.respond_to?(:date) ? doc.date : nil
        Array(doc.data['tags']).map(&:to_s).uniq.each { |tag| tags[tag] << doc }
      end
      tag_paths = paths(tags.keys)
      entries = tags.sort.map do |tag, docs|
        path = "tags/#{tag_paths[tag]}"
        sorted = ranked(docs)
        large = docs.size > LARGE_TAG
        archive(site, path, "##{tag}", sorted, '/tags/') if large
        {'label' => tag, 'count' => docs.size, 'archive_url' => large ? "/#{path}/" : nil,
         'anchor' => tag_paths[tag], 'items' => large ? sorted.first(5) : sorted}
      end.sort_by { |entry| [-entry['count'], entry['label'].downcase] }
      add_legacy_anchors(entries)
      groups = [[]]
      entries.each do |entry|
        current = groups.last
        if current.size >= INDEX_GROUPS || current.sum { |e| e['items'].size } + entry['items'].size > INDEX_ITEMS
          groups << []
        end
        groups.last << entry
      end
      used_ids = entries.flat_map { |e| [e['anchor'], e['legacy_anchor']].compact }.to_h { |id| [id, true] }
      entries.each do |entry|
        id = "tag-#{entry['anchor']}"
        id += '-section' while used_ids[id]
        entry['section_anchor'] = id
        used_ids[id] = true
      end
      groups.each_with_index do |group, i|
        path = i.zero? ? 'tags' : "tags/page/#{i + 1}"
        group.each do |entry|
          entry['section_url'] = "/#{path}/##{entry['section_anchor']}"
          entry['url'] = entry['archive_url'] || entry['section_url']
          next if entry['archive_url']
          # Use our tiny layout: jekyll-redirect-from overwrites sitemap data.
          page(site, "tags/#{entry['anchor']}", entry['label'], 'topic-redirect',
               'topic_redirect_url' => entry['section_url'], 'sitemap' => false)
        end
        next if i.zero?
        page(site, path, "Tags — page #{i + 1}", 'tags-index', 'tag_entries' => group, 'tag_page' => i + 1)
      end
      # The root source page and generated pages share one bounded layout.
      root = site.pages.find { |p| p.respond_to?(:url) && p.url == '/tags/' }
      root.data['tag_entries'] = groups.first if root
      root.data['tag_page'] = 1 if root
      site.data['topic_tags'] = entries
      site.data['topic_tag_groups'] = groups
      site.data['topic_tag_urls'] = entries.to_h { |entry| [entry['label'], entry['url']] }
      # Keep every compact tag anchor on the landing page for old inbound links.
      # Only document lists need pagination; the compact index is size-checked.
      site.data['topic_quality'] = %w[maturity confidence quality].map do |field|
        groups = (field == 'quality' ? posts : posts + wiki).group_by { |doc| doc.data[field].to_s }
        groups.delete('')
        slugs = paths(groups.keys)
        values = groups.keys.sort.map do |value|
          path = "quality/#{field}/#{slugs[value]}"
          sorted = ranked(groups[value])
          archive(site, path, "#{field.capitalize}: #{value}", sorted, '/quality/')
          {'label' => value, 'count' => sorted.size, 'url' => "/#{path}/",
           'anchor' => "#{field}-#{slugs[value]}", 'items' => sorted.first(5)}
        end
        add_legacy_anchors(values, "#{field}-")
        {'field' => field, 'values' => values}
      end
    end

    def paths(values)
      bases = values.to_h { |value| [value, Jekyll::Utils.slugify(value)] }
      counts = bases.values.tally
      # Reserve literal slugs first, so generated suffixes cannot overwrite one.
      used = bases.values.reject(&:empty?).to_h { |base| [base, true] }
      bases.sort.to_h do |value, base|
        slug = base
        if base.empty? || counts[base] > 1
          prefix = "#{base.empty? ? 'topic' : base}-#{Digest::SHA256.hexdigest(value)[0, 10]}"
          slug = prefix
          suffix = 1
          while used[slug]
            slug = "#{prefix}-#{suffix}"
            suffix += 1
          end
          used[slug] = true
        end
        [value, slug]
      end
    end

    def add_legacy_anchors(entries, prefix = '')
      used = entries.to_h { |entry| [entry['anchor'], true] }
      entries.each do |entry|
        legacy = prefix + Jekyll::Utils.slugify(entry['label'])
        next if legacy == prefix || used[legacy]
        # A colliding old fragment chooses one entry once, never duplicate IDs.
        entry['legacy_anchor'] = legacy
        used[legacy] = true
      end
    end

    def ranked(docs)
      docs.sort_by do |doc|
        rank = doc.data['wiki_rank']
        rank = nil unless rank && rank['ranked']
        # Pairwise standing is relative to the wiki snapshot, never a blog score.
        quality = doc.url.start_with?('/wiki/') ? 0 : (Float(doc.data['quality'], exception: false) || 0)
        [rank ? 0 : 1, rank ? rank['rank'] : -quality,
         doc.data['topic_date'] ? -doc.data['topic_date'].to_i : 0, doc.url]
      end
    end

    def archive(site, path, title, docs, parent)
      sorted = docs
      sorted.each_slice(PAGE_SIZE).with_index do |chunk, i|
        url = i.zero? ? path : "#{path}/page/#{i + 1}"
        page(site, url, title, 'topic-archive', {
          'sitemap' => i.zero? ? sitemap_entry(docs) : false,
          'archive_items' => chunk, 'archive_count' => docs.size, 'parent_url' => parent,
          'previous_url' => i.zero? ? nil : (i == 1 ? "/#{path}/" : "/#{path}/page/#{i}/"),
          'next_url' => (i + 1) * PAGE_SIZE < sorted.size ? "/#{path}/page/#{i + 2}/" : nil
        })
      end
    end

    def page(site, path, title, layout, data)
      result = Jekyll::PageWithoutAFile.new(site, site.source, path, 'index.html')
      result.data.merge!('layout' => layout, 'title' => title, 'hero' => true,
                         # Pagination and redirect stubs stay out of the sitemap.
                         'sitemap' => false).merge!(data)
      site.pages << result
    end

    # Archive page 1 is listed with a real lastmod: empty <lastmod>/<priority>
    # values were 612 Search Console errors (SuperuserLabs/bob-orbit#5).
    def sitemap_entry(docs)
      latest = docs.map { |doc| doc.data['topic_date'] }.compact.max
      entry = {'changefreq' => 'weekly'}
      entry['lastmod'] = latest if latest
      entry
    end
  end
end
