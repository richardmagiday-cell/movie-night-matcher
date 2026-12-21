import type { Movie } from './types';

// Used when no TMDB token is configured. These are public-domain films with short summaries
// written for this project; they have no posters and no ratings (rating 0 = unrated).
const movie = (id: number, title: string, year: number, genreIds: number[], overview: string): Movie => ({
  id,
  title,
  year,
  overview,
  posterPath: null,
  rating: 0,
  genreIds,
});

export const DEMO_MOVIES: Movie[] = [
  movie(900001, 'Nosferatu', 1922, [27, 14], 'A young estate agent travels to the Carpathian mountains to sell a house to a mysterious count, and brings a plague home with him.'),
  movie(900002, 'The General', 1926, [35, 28, 12], 'A Southern train engineer chases his stolen locomotive, and the woman he loves, across enemy lines in one of the great silent-era stunt comedies.'),
  movie(900003, 'Metropolis', 1927, [878, 18], 'In a towering city split between wealthy thinkers and underground workers, the son of the city’s master falls for a woman preaching unity.'),
  movie(900004, 'The Kid', 1921, [35, 18, 10751], 'A tramp finds an abandoned baby and raises him as his own, until the authorities come to take the boy away.'),
  movie(900005, 'Sherlock Jr.', 1924, [35, 9648], 'A movie projectionist who dreams of being a detective falls asleep on the job and walks straight into the film on screen.'),
  movie(900006, 'His Girl Friday', 1940, [35, 10749], 'A fast-talking newspaper editor tries to stop his ex-wife and star reporter from remarrying by tempting her with one last big story.'),
  movie(900007, 'Night of the Living Dead', 1968, [27, 53], 'Strangers barricade themselves in a farmhouse as the recently dead rise and surround them.'),
  movie(900008, 'Charade', 1963, [9648, 10749, 53], 'After her husband is murdered, a woman in Paris is pursued by men who want the fortune he stole, and helped by a charming stranger she can’t quite trust.'),
  movie(900009, 'D.O.A.', 1949, [80, 53], 'A man learns he has been poisoned and has only days to live, so he sets out to find his own murderer.'),
  movie(900010, 'Carnival of Souls', 1962, [27, 9648], 'After surviving a car crash, a church organist is drawn to an abandoned lakeside pavilion and haunted by a pale stranger.'),
  movie(900011, 'The Little Shop of Horrors', 1960, [35, 27], 'A hapless flower-shop clerk raises an unusual plant that becomes a local sensation, and develops a taste for human blood.'),
  movie(900012, 'Plan 9 from Outer Space', 1957, [878, 27], 'Aliens raise the dead to stop humanity from building a doomsday weapon, in a film famous for being gloriously bad.'),
  movie(900013, 'The Cabinet of Dr. Caligari', 1920, [27, 9648], 'A sinister showman and his sleepwalking servant arrive at a town fair just as a string of murders begins.'),
  movie(900014, 'Safety Last!', 1923, [35], 'A small-town clerk promises a publicity stunt to impress his girlfriend and ends up scaling a department store, clock and all.'),
  movie(900015, 'The Phantom of the Opera', 1925, [27, 10749], 'A disfigured genius haunting the Paris Opera House becomes obsessed with a young soprano.'),
  movie(900016, 'The Hitch-Hiker', 1953, [80, 53], 'Two friends on a fishing trip pick up a hitchhiker who turns out to be a killer on the run.'),
];
