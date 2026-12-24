/* One question per chapter. Each option carries its own reply; `right` is the index of the correct one. */
Q.CHECKS = {
  quanta: { ask: 'You make a red light ten times brighter. What changes?', right: 1, opts: [
    ['Each photon carries more energy', 'Only the colour can change that. Red photons stay small however many there are.'],
    ['More photons arrive', 'Brightness is a head count. The colour sets what each photon carries.'],
    ['The photons arrive faster', 'All light travels at the same speed, bright or dim.']] },
  atoms: { ask: 'Why does neon glow in different colours from sodium?', right: 0, opts: [
    ['Its energy levels are spaced differently', 'Every element has its own ladder, so every drop gives its own colours.'],
    ['It is hotter', 'Heat changes how brightly a gas glows, not which lines it has.'],
    ['Its electrons are a different kind', 'Electrons are identical in every atom. Only the ladder they stand on differs.']] },
  slits: { ask: 'What makes the stripes disappear?', right: 2, opts: [
    ['Sending the particles one at a time', 'The stripes still build up, dot by dot. Try One by one, then Flood.'],
    ['A person looking at the screen', 'People don’t matter here. The screen can be read a year later.'],
    ['Any record of which slit was used', 'A detector in an empty room is enough. Once the path is recorded, the two waves can’t cancel.']] },
  wave: { ask: 'Why can a trapped particle have only certain energies?', right: 1, opts: [
    ['The walls soak up the others', 'The walls take nothing. The other energies were never possible.'],
    ['Only some waves fit between the walls', 'One hump, two, three, but never two and a half. Each one that fits has its own energy.'],
    ['Nobody has pushed it hard enough', 'Pushing harder only moves it to a higher level. The gaps stay empty.']] },
  superposition: { ask: 'A qubit is in an even blend. You measure it and read 1. You measure it again straight away. What do you read?', right: 0, opts: [
    ['1, for certain', 'The first reading ended the blend. The qubit is now plain 1.'],
    ['0, to balance it out', 'It keeps no score. The first reading left it at plain 1.'],
    ['Either, like a coin toss', 'That was true before the first reading. Afterwards the blend is gone.']] },
  uncertainty: { ask: 'You pin an electron’s place down more tightly. What happens to its speed?', right: 2, opts: [
    ['It drops to zero', 'Then you would know both exactly, and no wave can manage that.'],
    ['Nothing', 'Try the slider: the two curves always trade off.'],
    ['It becomes less certain', 'A narrow wave is a mix of many wavelengths, and each one means a different speed.']] },
  tunnelling: { ask: 'You make the wall twice as thick. What happens to the odds of getting through?', right: 1, opts: [
    ['They halve', 'It is far worse than that. The wave fades by the same factor again with every extra slice of wall.'],
    ['They drop to far less than half', 'If one in ten got through before, only about one in a hundred will now.'],
    ['They stay the same', 'Thickness matters more than almost anything else. Try the slider.']] },
  exclusion: { ask: 'Why don’t all of an atom’s electrons sit in the lowest level?', right: 0, opts: [
    ['The seats there are already taken', 'Two electrons fill it. Everyone after that has to go higher.'],
    ['They are too light to fall', 'Weight has nothing to do with it. One electron alone falls straight to the bottom.'],
    ['The nucleus pushes them away', 'It pulls them in. Pauli’s rule is what keeps them out.']] },
  everyday: { ask: 'What is special about the photons in a laser beam?', right: 2, opts: [
    ['They travel faster', 'All light in empty space goes at one speed.'],
    ['Each one carries extra energy', 'A red laser photon carries the same as any other red photon of that colour.'],
    ['They are copies of each other', 'Same colour, same direction, in step. That is why the beam stays so narrow.']] },
  entanglement: { ask: 'Why can’t Asha use entanglement to send Ben a message?', right: 0, opts: [
    ['She can’t choose which result she gets', 'All she has is a coin toss. Ben’s list looks random until the two are compared.'],
    ['The link fades with distance', 'It has been tested over more than a thousand kilometres. Distance isn’t the trouble.'],
    ['Ben would have to know her angle first', 'Even if he does, his own results still look like coin tosses.']] },
  computing: { ask: 'What makes Grover’s search work?', right: 1, opts: [
    ['It opens every box at once and reads them all', 'Looking gives one answer only. The work has to happen before the look.'],
    ['Waves for wrong answers cancel', 'Each step shrinks them and grows the right one. Then one look is enough.'],
    ['It runs at a very high speed', 'Its steps are slower than your laptop’s. It just needs fewer of them.']] }
};
