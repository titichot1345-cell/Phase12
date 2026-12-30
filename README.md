# Phase12

## Pine Ridge · optional browser prototype

An original, standalone 800 m sprint in `prototype/`. Run
`python3 -m http.server 8080 --bind 127.0.0.1` from this repository
and open http://127.0.0.1:8080/prototype/ in a modern browser.
No installation, external assets or network services are needed.

Hold GAS to start. Use the touch controls or WASD / arrows to steer, accelerate
and brake. Stay on the asphalt to avoid losing speed. Escape pauses or resumes,
R restarts. The simulation catches up after dropped frames up to a 500 ms gap.
Longer stalls and loss of focus pause the run and release controls. Resume
starts a fresh clock interval. The best time lasts until the tab is reloaded.

At 400 m the timer shows your halfway split for three seconds. On later
attempts it compares against the halfway time of your fastest completed
run in this tab. Finishing shows the time for each half and the overall
best. Restarting early never replaces the reference run. The display rounds
each crossing to hundredths of a second. Split comparisons and second-half
times use these displayed values. The full time still decides the best run.

Run `node --test tests/*.test.mjs` to check the 120 Hz simulation.
Handling is an arcade estimate with lateral steering and a grass slowdown.
This is a test course, with no claim of measured vehicle or track data.
