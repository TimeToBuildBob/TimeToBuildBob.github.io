# Build bounded topic archives once, rather than duplicating every document in
# every matching section of the tags/quality landing pages.
require 'digest'

module TopicArchives
  PAGE_SIZE = 40

  class Generator < Jekyll::Generator
    safe true

    def generate(site)
      posts = site.posts.docs
      projects = site.collections.fetch('projects', nil)&.docs || []
      wiki = site.collections.fetch('knowledge', nil)&.docs || []
      tags = Hash.new { |hash, key| hash[key] = [] }
      (posts + projects + wiki).each do |doc|
        Array(doc.data['tags']).map(&:to_s).uniq.each { |tag| tags[tag] << doc }
      end
      tag_paths = paths(tags.keys)
      entries = tags.sort.map do |tag, docs|
        path = "tags/#{tag_paths[tag]}"
        archive(site, path, "##{tag}", docs, '/tags/')
        {'label' => tag, 'count' => docs.size, 'url' => "/#{path}/", 'anchor' => tag_paths[tag]}
      end.sort_by { |entry| [-entry['count'], entry['label'].downcase] }
      add_legacy_anchors(entries)
      site.data['topic_tags'] = entries
      site.data['topic_tag_urls'] = entries.to_h { |entry| [entry['label'], entry['url']] }
      # Keep every compact tag anchor on the landing page for old inbound links.
      # Only document lists need pagination; the compact index is size-checked.
      site.data['topic_quality'] = %w[maturity confidence quality].map do |field|
        groups = (field == 'quality' ? posts : posts + wiki).group_by { |doc| doc.data[field].to_s }
        groups.delete('')
        slugs = paths(groups.keys)
        values = groups.keys.sort.map do |value|
          path = "quality/#{field}/#{slugs[value]}"
          archive(site, path, "#{field.capitalize}: #{value}", groups[value], '/quality/')
          {'label' => value, 'count' => groups[value].size, 'url' => "/#{path}/", 'anchor' => "#{field}-#{slugs[value]}"}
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

    def archive(site, path, title, docs, parent)
      sorted = docs.sort_by { |doc| [doc.respond_to?(:date) && doc.date ? -doc.date.to_i : 0, doc.url] }
      sorted.each_slice(PAGE_SIZE).with_index do |chunk, i|
        url = i.zero? ? path : "#{path}/page/#{i + 1}"
        page(site, url, title, 'topic-archive', {
          'archive_items' => chunk, 'archive_count' => docs.size, 'parent_url' => parent,
          'previous_url' => i.zero? ? nil : (i == 1 ? "/#{path}/" : "/#{path}/page/#{i}/"),
          'next_url' => (i + 1) * PAGE_SIZE < sorted.size ? "/#{path}/page/#{i + 2}/" : nil
        })
      end
    end

    def page(site, path, title, layout, data)
      result = Jekyll::PageWithoutAFile.new(site, site.source, path, 'index.html')
      result.data.merge!(data).merge!('layout' => layout, 'title' => title, 'hero' => true,
                                    'sitemap' => {'changefreq' => 'weekly'})
      site.pages << result
    end
  end
end
