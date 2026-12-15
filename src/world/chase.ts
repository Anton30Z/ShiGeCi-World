// Hold the original travel direction while the camera catches up. Applying
// the same screen-space input every frame would steer the player in circles.
export class Chase {
  private anchor=0;
  private swept=0;
  private held=0;
  private pending=0;
  reset(){this.held=this.swept=this.pending=0;}
  private advance(dt:number){
    const yaw=Math.sign(this.pending)*Math.min(5.6*dt,Math.abs(this.pending)*(1-Math.exp(-10*dt)));
    this.pending-=yaw;
    if(Math.abs(this.pending)<.001)this.pending=0;
    return yaw;
  }
  step(x:number,z:number,dt:number,manual:boolean,destination:boolean){
    const length=Math.hypot(x,z);
    if(length<.12){
      this.held=this.swept=0;
      if(manual)this.pending=0;
      return {x,z,yaw:this.advance(dt)};
    }
    const angle=Math.atan2(x,-z);
    const difference=angle-this.anchor;
    if(!this.held||destination||Math.cos(difference)<.94){
      this.anchor=angle;
      this.swept=0;
    }
    this.held+=dt;
    const direction=angle-this.swept;
    this.pending=manual?0:Math.atan2(Math.sin(direction),Math.cos(direction));
    const yaw=this.advance(dt);
    this.swept+=yaw;
    return {x:length*Math.sin(direction-yaw),z:-length*Math.cos(direction-yaw),yaw};
  }
}
