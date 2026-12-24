/** Turns an entry of import-queue.json into a full record. Shared by the site and the importer. */
export const MUSEUMS = {
  nga: { name: 'National Gallery of Art', place: 'Washington, D.C.', page: (q) => `https://www.nga.gov/artworks/${q.objectId}`, image: (q, size) => `${q.iiif}/full/!${size}/0/default.jpg` },
  met: { name: 'The Metropolitan Museum of Art', place: 'New York', page: (q) => `https://www.metmuseum.org/art/collection/search/${q.objectId}` },
  mia: { name: 'Minneapolis Institute of Art', place: 'Minneapolis', page: (q) => `https://collections.artsmia.org/art/${q.objectId}`, license: 'Public domain', image: (q) => `https://img.artsmia.org/web_objects_cache/${q.file}_800.jpg` },
  saam: { name: 'Smithsonian American Art Museum', place: 'Washington, D.C.', page: (q) => q.url, image: (q) => `${q.image}&max=1600` },
};
export const metApi = (id) => `https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`;

export function toRecord(q, image, thumb = image) {
  const m = MUSEUMS[q.source], plate = q.source === 'nga';
  const flat = plate ? /retabl|panel|reredos|altar|lunette|painting|hide|deerskin|wall|plate/i.test(q.title) : q.form !== 'bulto';
  return {
    id: q.id, saintId: 'devotional-saints', title: q.title, type: flat ? 'retablo' : 'santo', region: q.region || 'New Mexico', thumbnailUrl: thumb, fullImageUrl: image,
    medium: plate ? `${flat ? 'Painted wooden retablo' : 'Carved polychrome wood bulto'} (Index of American Design)` : q.medium,
    era: plate ? `${q.date} (after historic New Mexico work)` : q.date, artist: plate ? `${q.artist} (Index of American Design)` : q.artist,
    sourceName: `${m.name}${plate ? ` (NGA ${q.objectId})` : ''}`, sourceUrl: m.page(q), license: m.license || 'CC0 1.0',
    citation: `${q.artist}, "${q.title}," ${q.date}, ${plate ? 'Index of American Design, ' : ''}${m.name}, ${m.place} (${q.accession}). Open Access.`,
    description: plate ? `${q.title}. Index of American Design watercolor record.` : `${q.title}. ${q.culture}, ${q.date}. ${q.medium}.`,
    ...(q.form && { formHint: q.form }), ...(plate && { record: 'drawing' }),
  };
}
