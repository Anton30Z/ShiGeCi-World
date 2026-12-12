// Quiet, plucked pentatonic notes. AudioContext is created only on a user gesture.
export class Chimes {
  private context = new AudioContext();
  private notes=[261.63,293.66,329.63,392,440];
  private tick=0;
  private timer=0;
  private pluck(hz:number,delay:number,volume:number){
    const c=this.context, t=c.currentTime+delay;
    for(const [harmonic,gain] of [[1,1],[2,.24],[3.02,.05]]) {
      const wave=c.createOscillator(), level=c.createGain();
      wave.frequency.value=hz*harmonic;
      level.gain.setValueAtTime(0,t);
      level.gain.linearRampToValueAtTime(volume*gain,t+.016);
      level.gain.exponentialRampToValueAtTime(.0001,t+3.4/harmonic);
      wave.connect(level).connect(c.destination);
      wave.start(t); wave.stop(t+3.6);
    }
  }
  visit(index:number){
    this.pluck(this.notes[index],0,.06);
    this.pluck(this.notes[(index+2)%5]*2,.16,.026);
  }
  play(){
    void this.context.resume();
    this.timer=window.setInterval(()=>{
      const score=[0,2,3,4,2,1,3,2,1,0,4,3,2,3,1,0], i=this.tick++%score.length;
      if(!(i%4))this.pluck(this.notes[score[i]]/2,0,.035);
      this.pluck(this.notes[score[i]]*(i%4===3?2:1),.13,.022);
    },1700);
  }
  stop(){window.clearInterval(this.timer);void this.context.close();}
}
