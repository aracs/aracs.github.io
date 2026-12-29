// Sample artist and sample works. Replace these values and images with the artist's own.
// All dimensions are width × height. Images keep their own proportions in each frame.
const artist = {
  name: "Elena Moreau",
  signature: "assets/artist/signature.svg", // Set to "" to show the name in type.
  studio: "assets/artist/studio.webp",
  studioAlt: "Paintbrushes, a palette and a charcoal drawing in the studio",
  email: "curatorial@galerielumiere.art",
  practice: "Painting & drawing",
  statement: [
    "I paint and draw along the Mediterranean coast. Most mornings I take a sketchbook out before the light gets too strong. A sloping shoulder, a dark shape in the trees, the distance between two boats. Sometimes a single line is enough to bring the whole day back.",
    "In the studio I work in oil, often from those small drawings. The portraits take longer. I like the moment when a sitter stops looking at me and turns to something outside the window."
  ]
};

const works = [
  {
    id: "the-quiet-coast", title: "The Quiet Coast", year: "2025",
    type: "Paintings", medium: "Oil on linen", size: "120 × 90 cm",
    image: "assets/artworks/the-quiet-coast.webp", room: "hall1",
    alt: "A woman in a vermilion shirt looking out across a blue sea and pale cliffs.",
    note: "The red came first. I had seen that shirt from halfway down the path, a bright shape against the water. Back in the studio I kept widening the band of blue until the two colours held each other in balance."
  },
  {
    id: "in-repose", title: "In Repose", year: "2025",
    type: "Drawings", medium: "Charcoal on paper", size: "40 × 50 cm",
    image: "assets/artworks/in-repose.webp", room: "hall2",
    alt: "A charcoal portrait of a woman with closed eyes and dark hair tied up loosely.",
    note: "I rubbed charcoal into the paper with a cloth, then drew the light back out with an eraser. The small bright edge at the eyelid was the last mark I made."
  },
  {
    id: "long-shadows", title: "Long Shadows", year: "2025",
    type: "Paintings", medium: "Oil on canvas", size: "135 × 90 cm",
    image: "assets/artworks/long-shadows.webp", room: "hall3",
    alt: "A group of cypresses casting long, dark shadows over a field of golden wheat.",
    note: "At the end of the afternoon the cypresses seemed to lie down in the wheat. I worked quickly across the field with the flat of a knife, leaving the grain of the canvas open in the light."
  },
  {
    id: "mothers-hands", title: "Mother’s Hands", year: "2024",
    type: "Drawings", medium: "Graphite on paper", size: "48 × 36 cm",
    image: "assets/artworks/mothers-hands.webp", room: "hall4",
    alt: "A graphite study of two hands laid gently over one another in a lap.",
    note: "My mother has a habit of folding her hands together when she listens. The sleeves changed with every sitting, so I left the lines of the earlier folds visible."
  },
  {
    id: "the-blue-jug", title: "The Blue Jug", year: "2024",
    type: "Paintings", medium: "Oil on linen", size: "80 × 80 cm",
    image: "assets/artworks/the-blue-jug.webp", room: "hall2",
    alt: "Red poppies in a cobalt jug with three lemons on a yellow table.",
    note: "By the second morning the poppies had started to drop their petals. I kept one on the table beside the lemons. That last small patch of red pulled the flowers down into the rest of the painting."
  },
  {
    id: "above-the-bay", title: "Above the Bay", year: "2024",
    type: "Drawings", medium: "Ink and wash on paper", size: "60 × 40 cm",
    image: "assets/artworks/above-the-bay.webp", room: "hall3",
    alt: "Tall cypresses, a hillside village and the distant bay drawn in ink and wash.",
    note: "A drawing made beside the upper road. I used the same brush for the dark trees and the distant headlands, rinsing it a little more with each hill."
  },
  {
    id: "last-boat", title: "Last Boat", year: "2023",
    type: "Paintings", medium: "Oil on canvas", size: "105 × 70 cm",
    image: "assets/artworks/last-boat.webp", room: "hall4",
    alt: "Two fishing boats at dusk, with a crescent moon above the lights of a harbour.",
    note: "There are a few minutes when the lamps along the quay are as bright as the sky. I went back three evenings in a row to watch the reflections break apart around the boats."
  }
];
