RALLYE 98  /  FORCE FEEDBACK

Install the wheelbase driver and extract the entire ZIP into its own folder.

Windows x64    Double-click Start Windows.cmd. The runtime is included.
macOS          Open Start Mac.command.
Linux          Run python3 start.py in the extracted folder with venv installed.

On macOS and Linux you need Python 3.9 or newer. The first launch installs
the Python packages in .venv inside the extracted folder using the internet.
Run the same launcher each time you want to play.

Leave the window open. On the Rallye 98 website open FFB Setup, enter the
six digits shown in the helper window and choose Connect. Allow loopback
access if prompted. Only enter the code on the Rallye 98 game site.

In Wheel setup bind Steering, check the device, then open Force feedback
and tuning. Start at low wheelbase torque. Arm feedback with Enter.
Pause immediately if the wheel pulls further into a turn. Invert force
direction before re-arming. Input and force depend on driver support.

Press Ctrl+C in the helper window to stop. Delete the extracted folder
to remove the helper and its private environment.
